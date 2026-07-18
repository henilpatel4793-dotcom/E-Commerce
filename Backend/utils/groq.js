import OpenAI from "openai";
let client = null;

const apiKey = () => process.env.AI_API_KEY || process.env.GROQ_API_KEY;
const baseURL = () =>
  process.env.AI_BASE_URL || process.env.AI_ENDPOINT || "https://api.groq.com/openai/v1";
const MODEL = () => process.env.AI_MODEL || process.env.GROQ_MODEL || "GPT OSS 120B";

export const aiEnabled = () => Boolean(apiKey());
export const groqEnabled = aiEnabled; // backward-compatible alias

const getClient = () => {
  if (!client) {
    client = new OpenAI({ apiKey: apiKey(), baseURL: baseURL() });
  }
  return client;
};

// Some models (e.g. GPT-OSS) are "reasoning" models that emit a chain of
// thought separately and may leave content empty if max_tokens is too low —
// hence the generous defaults below.
const contentOf = (res) => (res.choices?.[0]?.message?.content || "").trim();

// Plain text completion
export const chatComplete = async (messages, { temperature = 0.6, max_tokens = 1200 } = {}) => {
  const res = await getClient().chat.completions.create({
    model: MODEL(),
    messages,
    temperature,
    max_tokens,
  });
  return contentOf(res);
};

const stripFences = (s) => s.replace(/```json/gi, "").replace(/```/g, "").trim();

// Some gateways/models wrap the JSON under a key — unwrap common cases.
const unwrap = (obj) => {
  if (obj && typeof obj === "object" && !Array.isArray(obj)) {
    for (const k of ["content", "json_object", "response", "result", "data", "output"]) {
      if (obj[k] && typeof obj[k] === "object") return obj[k];
    }
  }
  return obj;
};

// JSON-mode completion — returns parsed object, or null on failure
export const chatJSON = async (messages, { temperature = 0.3, max_tokens = 1500 } = {}) => {
  const res = await getClient().chat.completions.create({
    model: MODEL(),
    messages,
    temperature,
    max_tokens,
    response_format: { type: "json_object" },
  });
  let raw = stripFences(contentOf(res));
  if (!raw) return null;
  try {
    return unwrap(JSON.parse(raw));
  } catch {
    const m = raw.match(/\{[\s\S]*\}/);
    if (m) {
      try {
        return unwrap(JSON.parse(m[0]));
      } catch {
        /* fall through */
      }
    }
    return null;
  }
};
