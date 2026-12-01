import { useState } from "react";
import { Link } from "react-router-dom";
import {
  FaBoxOpen,
  FaHeart,
  FaMapMarkerAlt,
  FaUserShield,
  FaStore,
  FaPlus,
  FaTrash,
  FaCheckCircle,
  FaEdit,
} from "react-icons/fa";
import toast from "react-hot-toast";
import client from "../api/client";
import { useAuth } from "../store/authStore";

const EMPTY_ADDR = {
  fullName: "",
  label: "Home",
  line1: "",
  city: "",
  state: "",
  pincode: "",
  phone: "",
  isDefault: false,
};

export default function Account() {
  const { user, setUser } = useAuth();
  const [tab, setTab] = useState("addresses"); // "addresses" | "security"

  // Profile / password form
  const [profile, setProfile] = useState({
    name: user?.name || "",
    currentPassword: "",
    newPassword: "",
  });
  const [savingProfile, setSavingProfile] = useState(false);

  // Address form
  const [addrModal, setAddrModal] = useState(false);
  const [editingIdx, setEditingIdx] = useState(null);
  const [addrForm, setAddrForm] = useState(EMPTY_ADDR);

  const saveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const { data } = await client.patch("/users/profile", profile);
      setUser(data.user);
      setProfile((p) => ({ ...p, currentPassword: "", newPassword: "" }));
      toast.success("Account settings saved!");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const openAddAddress = () => {
    setEditingIdx(null);
    setAddrForm({ ...EMPTY_ADDR, fullName: user?.name || "" });
    setAddrModal(true);
  };

  const openEditAddress = (a, idx) => {
    setEditingIdx(idx);
    setAddrForm({
      fullName: a.fullName || user?.name || "",
      label: a.label || "Home",
      line1: a.line1 || "",
      city: a.city || "",
      state: a.state || "",
      pincode: a.pincode || "",
      phone: a.phone || "",
      isDefault: Boolean(a.isDefault),
    });
    setAddrModal(true);
  };

  const submitAddress = async (e) => {
    e.preventDefault();
    try {
      const { data } =
        editingIdx !== null
          ? await client.put(`/users/address/${editingIdx}`, addrForm)
          : await client.post("/users/address", addrForm);
      setUser({ ...user, addresses: data.addresses });
      setAddrModal(false);
      toast.success(editingIdx !== null ? "Address updated" : "Address added");
    } catch (err) {
      toast.error(err.message);
    }
  };

  const removeAddress = async (idx) => {
    if (!confirm("Delete this saved address?")) return;
    try {
      const { data } = await client.delete(`/users/address/${idx}`);
      setUser({ ...user, addresses: data.addresses });
      toast.success("Address removed");
    } catch (err) {
      toast.error(err.message);
    }
  };

  const makeDefault = async (idx) => {
    try {
      const { data } = await client.patch(`/users/address/${idx}/default`);
      setUser({ ...user, addresses: data.addresses });
      toast.success("Default address updated");
    } catch (err) {
      toast.error(err.message);
    }
  };

  const addresses = user?.addresses || [];

  return (
    <div className="mx-auto max-w-5xl px-3 py-6 sm:px-4">
      <h1 className="text-2xl font-bold text-slate-900">Your Account</h1>
      <p className="mt-0.5 text-xs text-slate-500">
        {user?.name} · {user?.email}
        {user?.customerId ? ` · ID: ${user.customerId}` : ""}
      </p>

      {/* Quick Amazon-style Account Hub Cards */}
      <div className="mt-5 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          to="/orders"
          className="flex items-start gap-3 rounded-md border border-slate-200 bg-white p-4 hover:bg-slate-50"
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-amber-50 text-accent">
            <FaBoxOpen size={18} />
          </span>
          <div>
            <p className="text-sm font-bold text-slate-900">Your Orders</p>
            <p className="text-xs text-slate-500">Track, return, or buy things again</p>
          </div>
        </Link>

        <button
          type="button"
          onClick={() => setTab("security")}
          className={`flex items-start gap-3 rounded-md border bg-white p-4 text-left hover:bg-slate-50 ${
            tab === "security" ? "border-accent ring-1 ring-accent" : "border-slate-200"
          }`}
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-amber-50 text-accent">
            <FaUserShield size={18} />
          </span>
          <div>
            <p className="text-sm font-bold text-slate-900">Login &amp; Security</p>
            <p className="text-xs text-slate-500">Edit name or change password</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setTab("addresses")}
          className={`flex items-start gap-3 rounded-md border bg-white p-4 text-left hover:bg-slate-50 ${
            tab === "addresses" ? "border-accent ring-1 ring-accent" : "border-slate-200"
          }`}
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-amber-50 text-accent">
            <FaMapMarkerAlt size={18} />
          </span>
          <div>
            <p className="text-sm font-bold text-slate-900">Your Addresses</p>
            <p className="text-xs text-slate-500">Edit addresses for orders &amp; gifts</p>
          </div>
        </button>

        {user?.role === "seller" || user?.role === "admin" ? (
          <Link
            to="/seller"
            className="flex items-start gap-3 rounded-md border border-slate-200 bg-white p-4 hover:bg-slate-50"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-amber-50 text-accent">
              <FaStore size={18} />
            </span>
            <div>
              <p className="text-sm font-bold text-slate-900">Seller Central</p>
              <p className="text-xs text-slate-500">Manage inventory &amp; orders</p>
            </div>
          </Link>
        ) : (
          <Link
            to="/wishlist"
            className="flex items-start gap-3 rounded-md border border-slate-200 bg-white p-4 hover:bg-slate-50"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-amber-50 text-accent">
              <FaHeart size={18} />
            </span>
            <div>
              <p className="text-sm font-bold text-slate-900">Your Wish List</p>
              <p className="text-xs text-slate-500">View saved products &amp; deals</p>
            </div>
          </Link>
        )}
      </div>

      {/* Active Section */}
      {tab === "addresses" ? (
        <div className="mt-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Saved Addresses</h2>
            <button
              type="button"
              onClick={openAddAddress}
              className="flex items-center gap-1.5 rounded-full bg-cta-yellow px-4 py-1.5 text-xs font-bold text-slate-900 hover:bg-cta-yellow-hover"
            >
              <FaPlus size={10} /> Add New Address
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {/* Add Address Dashed Tile */}
            <button
              type="button"
              onClick={openAddAddress}
              className="flex min-h-44 flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed border-slate-300 bg-white p-6 text-slate-500 hover:border-accent hover:text-slate-800"
            >
              <FaPlus size={22} />
              <span className="text-sm font-bold">Add address</span>
            </button>

            {addresses.map((a, idx) => (
              <div
                key={idx}
                className="flex flex-col justify-between rounded-md border border-slate-200 bg-white p-4 text-xs"
              >
                <div>
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                      {a.label || "Home"}
                    </span>
                    {a.isDefault && (
                      <span className="flex items-center gap-1 font-bold text-[#007600]">
                        <FaCheckCircle size={11} /> Default
                      </span>
                    )}
                  </div>
                  <p className="mt-2.5 text-sm font-bold text-slate-900">
                    {a.fullName || user?.name}
                  </p>
                  <p className="mt-1 text-slate-600">{a.line1}</p>
                  <p className="text-slate-600">
                    {a.city}, {a.state} {a.pincode}
                  </p>
                  <p className="mt-1 text-slate-600">Phone number: {a.phone}</p>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5 font-semibold text-link">
                  <button
                    type="button"
                    onClick={() => openEditAddress(a, idx)}
                    className="flex items-center gap-1 hover:underline"
                  >
                    <FaEdit size={11} /> Edit
                  </button>
                  <span className="text-slate-300">|</span>
                  <button
                    type="button"
                    onClick={() => removeAddress(idx)}
                    className="flex items-center gap-1 text-red-600 hover:underline"
                  >
                    <FaTrash size={10} /> Remove
                  </button>
                  {!a.isDefault && (
                    <>
                      <span className="text-slate-300">|</span>
                      <button
                        type="button"
                        onClick={() => makeDefault(idx)}
                        className="hover:underline"
                      >
                        Set as Default
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-6 max-w-lg rounded-md border border-slate-200 bg-white p-5">
          <h2 className="text-lg font-bold text-slate-900">Login &amp; Security</h2>
          <form onSubmit={saveProfile} className="mt-4 space-y-3.5 text-sm">
            <div>
              <label className="block text-xs font-bold text-slate-700">Your Name</label>
              <input
                required
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                className="mt-1 w-full rounded border border-slate-300 px-3 py-2 outline-none focus:border-accent"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700">Email (read-only)</label>
              <input
                disabled
                value={user?.email || ""}
                className="mt-1 w-full rounded border border-slate-200 bg-slate-50 px-3 py-2 text-slate-500"
              />
            </div>

            <hr className="border-slate-200" />
            <p className="text-xs font-bold text-slate-700">
              Change Password <span className="font-normal text-slate-400">(optional)</span>
            </p>
            <input
              type="password"
              value={profile.currentPassword}
              onChange={(e) => setProfile({ ...profile, currentPassword: e.target.value })}
              placeholder="Current password"
              className="w-full rounded border border-slate-300 px-3 py-2 outline-none focus:border-accent"
            />
            <input
              type="password"
              value={profile.newPassword}
              onChange={(e) => setProfile({ ...profile, newPassword: e.target.value })}
              placeholder="New password (at least 8 characters)"
              className="w-full rounded border border-slate-300 px-3 py-2 outline-none focus:border-accent"
            />

            <button
              type="submit"
              disabled={savingProfile}
              className="rounded-full bg-cta-yellow px-6 py-2 text-xs font-bold text-slate-900 hover:bg-cta-yellow-hover disabled:opacity-60"
            >
              {savingProfile ? "Saving..." : "Save changes"}
            </button>
          </form>
        </div>
      )}

      {/* Add / Edit Address Modal */}
      {addrModal && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-lg bg-white p-5 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900">
              {editingIdx !== null ? "Edit delivery address" : "Add a new address"}
            </h3>
            <form onSubmit={submitAddress} className="mt-4 space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  required
                  value={addrForm.fullName}
                  onChange={(e) => setAddrForm({ ...addrForm, fullName: e.target.value })}
                  placeholder="Full name"
                  className="rounded border border-slate-300 px-3 py-2 outline-none focus:border-accent"
                />
                <select
                  value={addrForm.label}
                  onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
                  className="rounded border border-slate-300 px-3 py-2 outline-none focus:border-accent"
                >
                  <option value="Home">Home</option>
                  <option value="Work">Work</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <input
                required
                value={addrForm.line1}
                onChange={(e) => setAddrForm({ ...addrForm, line1: e.target.value })}
                placeholder="House no., Building, Street, Area"
                className="w-full rounded border border-slate-300 px-3 py-2 outline-none focus:border-accent"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  required
                  value={addrForm.city}
                  onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                  placeholder="City"
                  className="rounded border border-slate-300 px-3 py-2 outline-none focus:border-accent"
                />
                <input
                  required
                  value={addrForm.state}
                  onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                  placeholder="State"
                  className="rounded border border-slate-300 px-3 py-2 outline-none focus:border-accent"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  required
                  value={addrForm.pincode}
                  onChange={(e) =>
                    setAddrForm({
                      ...addrForm,
                      pincode: e.target.value.replace(/\D/g, "").slice(0, 6),
                    })
                  }
                  placeholder="6-digit Pincode"
                  maxLength={6}
                  className="rounded border border-slate-300 px-3 py-2 outline-none focus:border-accent"
                />
                <input
                  required
                  value={addrForm.phone}
                  onChange={(e) =>
                    setAddrForm({
                      ...addrForm,
                      phone: e.target.value.replace(/\D/g, "").slice(0, 10),
                    })
                  }
                  placeholder="10-digit Mobile"
                  maxLength={10}
                  className="rounded border border-slate-300 px-3 py-2 outline-none focus:border-accent"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={addrForm.isDefault}
                  onChange={(e) => setAddrForm({ ...addrForm, isDefault: e.target.checked })}
                  className="accent-accent"
                />
                Make this my default address
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddrModal(false)}
                  className="rounded-full border border-slate-300 px-4 py-1.5 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-cta-yellow px-5 py-1.5 text-xs font-bold text-slate-900 hover:bg-cta-yellow-hover"
                >
                  Save Address
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
