import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import mingo from "mingo";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, "../.data");
const DATA_FILE = path.join(DATA_DIR, "store.json");

const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Translate `$text: { $search }` into fast multi-field regex `$and` clauses
// so text search works identically in embedded mode without a mongod text index.
function normalizeFilter(filter) {
  if (!filter || typeof filter !== "object") return {};
  if (Array.isArray(filter)) return filter.map(normalizeFilter);

  const out = {};
  const extraAnd = [];

  for (const [k, v] of Object.entries(filter)) {
    if (k === "$text" && v && typeof v === "object" && v.$search) {
      const tokens = String(v.$search)
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 8);
      for (const tok of tokens) {
        const rx = new RegExp(escapeRegex(tok), "i");
        extraAnd.push({
          $or: [
            { title: rx },
            { brand: rx },
            { category: rx },
            { tags: rx },
            { description: rx },
          ],
        });
      }
      continue;
    }
    if (k === "$and" || k === "$or" || k === "$nor") {
      out[k] = Array.isArray(v) ? v.map(normalizeFilter) : v;
    } else {
      out[k] = v;
    }
  }

  if (extraAnd.length > 0) {
    out.$and = [...(out.$and || []), ...extraAnd];
  }
  return out;
}

class EmbeddedCursor {
  constructor(docs, filter = {}, options = {}, cloneDoc) {
    this._source = docs;
    this._filter = normalizeFilter(filter);
    this._sort = options.sort || null;
    this._skip = options.skip || 0;
    this._limit = options.limit || 0;
    this._projection = options.projection || null;
    this._clone = cloneDoc;
    this._results = null;
    this._idx = 0;
  }

  sort(spec) {
    this._sort = spec;
    return this;
  }
  skip(n) {
    this._skip = n || 0;
    return this;
  }
  limit(n) {
    this._limit = n || 0;
    return this;
  }
  project(spec) {
    this._projection = spec;
    return this;
  }
  batchSize() {
    return this;
  }
  hint() {
    return this;
  }
  collation() {
    return this;
  }
  maxTimeMS() {
    return this;
  }

  _materialize() {
    if (this._results) return this._results;
    let cur = mingo.find(this._source, this._filter, this._projection || undefined);
    if (this._sort && Object.keys(this._sort).length > 0) {
      cur = cur.sort(this._sort);
    }
    if (this._skip > 0) cur = cur.skip(this._skip);
    if (this._limit > 0) cur = cur.limit(this._limit);
    this._results = cur.all().map((d) => this._clone(d));
    return this._results;
  }

  async toArray() {
    return this._materialize();
  }

  async next() {
    const arr = this._materialize();
    if (this._idx >= arr.length) return null;
    return arr[this._idx++];
  }

  async hasNext() {
    const arr = this._materialize();
    return this._idx < arr.length;
  }

  async close() {}

  async *[Symbol.asyncIterator]() {
    const arr = this._materialize();
    for (const item of arr) yield item;
  }
}

class EmbeddedAggCursor {
  constructor(docs, pipeline = [], cloneDoc) {
    this._docs = docs;
    this._pipeline = pipeline;
    this._clone = cloneDoc;
    this._results = null;
    this._idx = 0;
  }

  _materialize() {
    if (this._results) return this._results;
    const normalized = this._pipeline.map((stage) =>
      stage.$match ? { $match: normalizeFilter(stage.$match) } : stage
    );
    const agg = new mingo.Aggregator(normalized);
    this._results = agg.run(this._docs).map((d) => this._clone(d));
    return this._results;
  }

  async toArray() {
    return this._materialize();
  }

  async next() {
    const arr = this._materialize();
    return this._idx < arr.length ? arr[this._idx++] : null;
  }

  async close() {}

  async *[Symbol.asyncIterator]() {
    for (const item of this._materialize()) yield item;
  }
}

export function attachEmbeddedMongo(mongoose, { persist = true } = {}) {
  const { ObjectId, EJSON } = mongoose.mongo.BSON;
  const collections = new Map();
  let saveTimer = null;

  const cloneDoc = (doc) => {
    if (doc == null || typeof doc !== "object") return doc;
    if (doc instanceof ObjectId) return new ObjectId(doc.toString());
    if (doc instanceof Date) return new Date(doc.getTime());
    if (Array.isArray(doc)) return doc.map(cloneDoc);
    const copy = {};
    for (const [k, v] of Object.entries(doc)) {
      copy[k] = cloneDoc(v);
    }
    return copy;
  };

  if (persist && fs.existsSync(DATA_FILE)) {
    try {
      const raw = fs.readFileSync(DATA_FILE, "utf-8");
      const parsed = EJSON.parse(raw);
      for (const [name, docs] of Object.entries(parsed || {})) {
        if (Array.isArray(docs)) collections.set(name, docs);
      }
    } catch (err) {
      console.warn(`⚠️ Could not load embedded DB snapshot (${err.message}); starting fresh.`);
    }
  }

  const scheduleSave = () => {
    if (!persist) return;
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try {
        fs.mkdirSync(DATA_DIR, { recursive: true });
        const obj = {};
        for (const [name, docs] of collections.entries()) {
          obj[name] = docs;
        }
        const tmp = `${DATA_FILE}.tmp`;
        fs.writeFileSync(tmp, EJSON.stringify(obj));
        fs.renameSync(tmp, DATA_FILE);
      } catch (err) {
        console.warn("⚠️ Embedded DB save warning:", err.message);
      }
    }, 250);
    if (typeof saveTimer.unref === "function") saveTimer.unref();
  };

  const getStore = (name) => {
    if (!collections.has(name)) collections.set(name, []);
    return collections.get(name);
  };

  const applyModifier = (target, update, isInsert = false) => {
    const hasOps = Object.keys(update || {}).some((k) => k.startsWith("$"));
    if (!hasOps) {
      const id = target._id;
      for (const k of Object.keys(target)) delete target[k];
      Object.assign(target, cloneDoc(update));
      if (id !== undefined && target._id === undefined) target._id = id;
      return;
    }

    const cleanUpdate = cloneDoc(update);
    if (!isInsert && cleanUpdate.$setOnInsert) {
      delete cleanUpdate.$setOnInsert;
    } else if (isInsert && cleanUpdate.$setOnInsert) {
      cleanUpdate.$set = { ...(cleanUpdate.$setOnInsert || {}), ...(cleanUpdate.$set || {}) };
      delete cleanUpdate.$setOnInsert;
    }
    mingo.update(target, cleanUpdate);
  };

  const extractFilterEquality = (filter) => {
    const seed = {};
    for (const [k, v] of Object.entries(filter || {})) {
      if (k.startsWith("$")) continue;
      if (v && typeof v === "object" && !(v instanceof ObjectId) && !(v instanceof Date) && !Array.isArray(v)) {
        continue;
      }
      if (!k.includes(".")) seed[k] = cloneDoc(v);
    }
    return seed;
  };

  const makeCollection = (name) => {
    const indexes = [{ name: "_id_", key: { _id: 1 } }];

    return {
      collectionName: name,
      namespace: `shopzone.${name}`,

      find(filter = {}, options = {}) {
        return new EmbeddedCursor(getStore(name), filter, options, cloneDoc);
      },

      async findOne(filter = {}, options = {}) {
        const cur = new EmbeddedCursor(getStore(name), filter, { ...options, limit: 1 }, cloneDoc);
        return cur.next();
      },

      async insertOne(doc) {
        const store = getStore(name);
        const copy = cloneDoc(doc);
        if (copy._id === undefined) copy._id = new ObjectId();
        store.push(copy);
        scheduleSave();
        return { acknowledged: true, insertedId: copy._id };
      },

      async insertMany(docs = []) {
        const store = getStore(name);
        const insertedIds = {};
        docs.forEach((d, idx) => {
          const copy = cloneDoc(d);
          if (copy._id === undefined) copy._id = new ObjectId();
          store.push(copy);
          insertedIds[idx] = copy._id;
        });
        scheduleSave();
        return { acknowledged: true, insertedCount: docs.length, insertedIds };
      },

      async updateOne(filter = {}, update = {}, options = {}) {
        const store = getStore(name);
        const q = new mingo.Query(normalizeFilter(filter));
        const idx = store.findIndex((d) => q.test(d));
        if (idx >= 0) {
          applyModifier(store[idx], update, false);
          scheduleSave();
          return { acknowledged: true, matchedCount: 1, modifiedCount: 1, upsertedCount: 0, upsertedId: null };
        }
        if (options.upsert) {
          const doc = { _id: new ObjectId(), ...extractFilterEquality(filter) };
          applyModifier(doc, update, true);
          store.push(doc);
          scheduleSave();
          return { acknowledged: true, matchedCount: 0, modifiedCount: 0, upsertedCount: 1, upsertedId: doc._id };
        }
        return { acknowledged: true, matchedCount: 0, modifiedCount: 0, upsertedCount: 0, upsertedId: null };
      },

      async updateMany(filter = {}, update = {}) {
        const store = getStore(name);
        const q = new mingo.Query(normalizeFilter(filter));
        let count = 0;
        for (const doc of store) {
          if (q.test(doc)) {
            applyModifier(doc, update, false);
            count++;
          }
        }
        if (count > 0) scheduleSave();
        return { acknowledged: true, matchedCount: count, modifiedCount: count };
      },

      async replaceOne(filter = {}, replacement = {}, options = {}) {
        return this.updateOne(filter, replacement, options);
      },

      async deleteOne(filter = {}) {
        const store = getStore(name);
        const q = new mingo.Query(normalizeFilter(filter));
        const idx = store.findIndex((d) => q.test(d));
        if (idx >= 0) {
          store.splice(idx, 1);
          scheduleSave();
          return { acknowledged: true, deletedCount: 1 };
        }
        return { acknowledged: true, deletedCount: 0 };
      },

      async deleteMany(filter = {}) {
        const store = getStore(name);
        if (!filter || Object.keys(filter).length === 0) {
          const deletedCount = store.length;
          store.length = 0;
          if (deletedCount > 0) scheduleSave();
          return { acknowledged: true, deletedCount };
        }
        const q = new mingo.Query(normalizeFilter(filter));
        const kept = store.filter((d) => !q.test(d));
        const deletedCount = store.length - kept.length;
        collections.set(name, kept);
        if (deletedCount > 0) scheduleSave();
        return { acknowledged: true, deletedCount };
      },

      async findOneAndUpdate(filter = {}, update = {}, options = {}) {
        const store = getStore(name);
        const q = new mingo.Query(normalizeFilter(filter));
        let matches = store.filter((d) => q.test(d));
        if (options.sort && matches.length > 1) {
          matches = mingo.find(matches, {}).sort(options.sort).all();
        }
        const returnAfter = options.returnDocument === "after" || options.new === true;
        const includeMeta = options.includeResultMetadata === true || options.rawResult === true;

        if (matches.length > 0) {
          const target = matches[0];
          const before = cloneDoc(target);
          applyModifier(target, update, false);
          scheduleSave();
          const value = returnAfter ? cloneDoc(target) : before;
          return includeMeta
            ? { value, ok: 1, lastErrorObject: { n: 1, updatedExisting: true } }
            : value;
        }

        if (options.upsert) {
          const doc = { _id: new ObjectId(), ...extractFilterEquality(filter) };
          applyModifier(doc, update, true);
          store.push(doc);
          scheduleSave();
          const value = returnAfter ? cloneDoc(doc) : null;
          return includeMeta
            ? { value, ok: 1, lastErrorObject: { n: 1, updatedExisting: false, upserted: doc._id } }
            : value;
        }

        return includeMeta
          ? { value: null, ok: 1, lastErrorObject: { n: 0, updatedExisting: false } }
          : null;
      },

      async findOneAndDelete(filter = {}, options = {}) {
        const store = getStore(name);
        const q = new mingo.Query(normalizeFilter(filter));
        let matches = store.filter((d) => q.test(d));
        if (options.sort && matches.length > 1) {
          matches = mingo.find(matches, {}).sort(options.sort).all();
        }
        const includeMeta = options.includeResultMetadata === true || options.rawResult === true;
        if (matches.length === 0) {
          return includeMeta ? { value: null, ok: 1 } : null;
        }
        const target = matches[0];
        const idx = store.indexOf(target);
        if (idx >= 0) store.splice(idx, 1);
        scheduleSave();
        const cloned = cloneDoc(target);
        return includeMeta ? { value: cloned, ok: 1 } : cloned;
      },

      async countDocuments(filter = {}) {
        const store = getStore(name);
        if (!filter || Object.keys(filter).length === 0) return store.length;
        const q = new mingo.Query(normalizeFilter(filter));
        let n = 0;
        for (const doc of store) {
          if (q.test(doc)) n++;
        }
        return n;
      },

      async estimatedDocumentCount() {
        return getStore(name).length;
      },

      async distinct(field, filter = {}) {
        const store = getStore(name);
        const cur = mingo.find(store, normalizeFilter(filter));
        const values = new Set();
        const results = [];
        for (const doc of cur) {
          const parts = String(field).split(".");
          let curVal = doc;
          for (const p of parts) curVal = curVal?.[p];
          const items = Array.isArray(curVal) ? curVal : [curVal];
          for (const item of items) {
            if (item === undefined || item === null) continue;
            const key = item instanceof ObjectId ? `oid:${item.toString()}` : `${typeof item}:${String(item)}`;
            if (!values.has(key)) {
              values.add(key);
              results.push(cloneDoc(item));
            }
          }
        }
        return results;
      },

      aggregate(pipeline = []) {
        return new EmbeddedAggCursor(getStore(name), pipeline, cloneDoc);
      },

      async bulkWrite(ops = []) {
        let insertedCount = 0;
        let matchedCount = 0;
        let modifiedCount = 0;
        let upsertedCount = 0;
        let deletedCount = 0;
        for (const op of ops) {
          if (op.insertOne) {
            await this.insertOne(op.insertOne.document);
            insertedCount++;
          } else if (op.updateOne) {
            const r = await this.updateOne(op.updateOne.filter, op.updateOne.update, {
              upsert: op.updateOne.upsert,
            });
            matchedCount += r.matchedCount;
            modifiedCount += r.modifiedCount;
            upsertedCount += r.upsertedCount;
          } else if (op.updateMany) {
            const r = await this.updateMany(op.updateMany.filter, op.updateMany.update);
            matchedCount += r.matchedCount;
            modifiedCount += r.modifiedCount;
          } else if (op.deleteOne) {
            const r = await this.deleteOne(op.deleteOne.filter);
            deletedCount += r.deletedCount;
          } else if (op.deleteMany) {
            const r = await this.deleteMany(op.deleteMany.filter);
            deletedCount += r.deletedCount;
          }
        }
        return {
          acknowledged: true,
          insertedCount,
          matchedCount,
          modifiedCount,
          upsertedCount,
          deletedCount,
        };
      },

      async createIndex(spec, options = {}) {
        const idxName =
          options.name ||
          Object.entries(spec || {})
            .map(([k, v]) => `${k}_${v}`)
            .join("_");
        indexes.push({ name: idxName, key: spec });
        return idxName;
      },

      async createIndexes(specs = []) {
        return Promise.all(specs.map((s) => this.createIndex(s.key || s, s)));
      },

      async indexInformation() {
        const info = {};
        for (const idx of indexes) info[idx.name] = Object.entries(idx.key);
        return info;
      },

      async dropIndexes() {
        return true;
      },
    };
  };

  const collectionCache = new Map();
  const db = {
    databaseName: "shopzone",
    collection(name) {
      if (!collectionCache.has(name)) {
        collectionCache.set(name, makeCollection(name));
      }
      return collectionCache.get(name);
    },
    admin() {
      return {
        listDatabases: async () => ({ databases: [{ name: "shopzone" }] }),
        ping: async () => ({ ok: 1 }),
      };
    },
  };

  const makeFakeSession = () => ({
    id: { id: { buffer: Buffer.alloc(16) } },
    inTransaction: () => false,
    startTransaction: () => {},
    commitTransaction: async () => {},
    abortTransaction: async () => {},
    withTransaction: async (fn) => await fn(),
    endSession: async () => {},
    toBSON: () => ({}),
  });

  const client = {
    s: { url: "mongodb://embedded-local/shopzone", options: { dbName: "shopzone" } },
    topology: { description: { type: "Single" } },
    db: () => db,
    startSession: () => makeFakeSession(),
    close: async () => {
      if (saveTimer) {
        clearTimeout(saveTimer);
        saveTimer = null;
      }
    },
    on: () => client,
    once: () => client,
    removeListener: () => client,
    setMaxListeners: () => client,
  };

  const conn = mongoose.connection;
  conn.db = db;
  conn.client = client;
  conn.host = "embedded-local";
  conn.port = 0;
  conn.name = "shopzone";
  conn.readyState = 1; // STATES.connected
  conn.startSession = async () => makeFakeSession();
  mongoose.startSession = async () => makeFakeSession();

  conn.onOpen();
  for (const colName of Object.keys(conn.collections)) {
    conn.collections[colName].onOpen();
  }

  return { db, client, flush: () => scheduleSave() };
}
