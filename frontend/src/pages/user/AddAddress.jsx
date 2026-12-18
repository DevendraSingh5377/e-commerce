import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { FaArrowLeft, FaCheck, FaMapMarkerAlt, FaPlus, FaTrash } from "react-icons/fa";
import {
  addAddress,
  deleteAddress,
  getAddresses,
  setDefaultAddress,
  updateAddress,
} from "../../services/addressService";
import "./AddressBook.css";

const blankAddress = {
  fullName: "",
  phone: "",
  addressLine1: "",
  addressLine2: "",
  city: "",
  state: "",
  pincode: "",
  country: "India",
};

const AddAddress = () => {
  const navigate = useNavigate();
  const [addresses, setAddresses] = useState([]);
  const [form, setForm] = useState(blankAddress);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadAddresses = useCallback(async () => {
    try {
      const data = await getAddresses();
      setAddresses(data.addresses || []);
    } catch (error) {
      toast.error(error?.response?.data?.message || "Unable to load addresses.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAddresses();
  }, [loadAddresses]);

  const resetForm = () => {
    setForm(blankAddress);
    setEditingId(null);
  };

  const beginEdit = (address) => {
    setEditingId(address._id);
    setForm({ ...blankAddress, ...address });
    document.getElementById("address-form")?.scrollIntoView({ behavior: "smooth" });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const result = editingId
        ? await updateAddress(editingId, form)
        : await addAddress(form);
      toast.success(result.message || (editingId ? "Address updated" : "Address saved"));
      resetForm();
      await loadAddresses();
    } catch (error) {
      toast.error(error?.response?.data?.message || "Could not save address.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      const result = await deleteAddress(id);
      toast.success(result.message || "Address deleted");
      await loadAddresses();
    } catch (error) {
      toast.error(error?.response?.data?.message || "Could not delete address.");
    }
  };

  const handleDefault = async (id) => {
    try {
      const result = await setDefaultAddress(id);
      toast.success(result.message || "Default address updated");
      await loadAddresses();
    } catch (error) {
      toast.error(error?.response?.data?.message || "Could not update default address.");
    }
  };

  return (
    <main className="address-book-page">
      <header className="address-book-header">
        <Link to="/profile" className="address-back"><FaArrowLeft /> Account</Link>
        <div>
          <span className="address-eyebrow">Delivery details</span>
          <h1>Your addresses</h1>
          <p>Manage the places where your badminton gear gets delivered.</p>
        </div>
        <button type="button" className="address-add-action" onClick={() => { resetForm(); document.getElementById("address-form")?.scrollIntoView({ behavior: "smooth" }); }}>
          <FaPlus /> Add address
        </button>
      </header>

      {loading ? <div className="address-loading">Loading your address book...</div> : (
        <section className="address-book-grid">
          <div className="address-list">
            {addresses.length === 0 ? (
              <div className="address-empty"><FaMapMarkerAlt /><h2>No saved addresses</h2><p>Add a delivery address to make checkout faster.</p></div>
            ) : addresses.map((address) => (
              <article className="saved-address" key={address._id}>
                <div className="saved-address-top">
                  <span className="address-type"><FaMapMarkerAlt /> Delivery address</span>
                  {address.isDefault && <span className="default-label"><FaCheck /> Default</span>}
                </div>
                <h2>{address.fullName}</h2>
                <p>{address.addressLine1}{address.addressLine2 ? `, ${address.addressLine2}` : ""}</p>
                <p>{address.city}, {address.state} {address.pincode}</p>
                <p>{address.country} · {address.phone}</p>
                <div className="saved-address-actions">
                  {!address.isDefault && <button type="button" onClick={() => handleDefault(address._id)}>Set as default</button>}
                  <button type="button" onClick={() => beginEdit(address)}>Edit</button>
                  <button type="button" className="address-delete" aria-label={`Delete address for ${address.fullName}`} onClick={() => handleDelete(address._id)}><FaTrash /></button>
                </div>
              </article>
            ))}
            {addresses.length > 0 && <button type="button" className="address-checkout-link" onClick={() => navigate("/checkout")}>Continue to checkout</button>}
          </div>

          <form id="address-form" className="address-form" onSubmit={handleSubmit}>
            <div className="address-form-title">
              <span>{editingId ? "Update saved place" : "New delivery place"}</span>
              <h2>{editingId ? "Edit address" : "Add an address"}</h2>
            </div>
            <div className="address-fields">
              <label className="wide-field">Full name<input autoComplete="name" name="fullName" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required /></label>
              <label>Phone number<input autoComplete="tel" name="phone" type="tel" inputMode="tel" pattern="[+0-9() -]{8,18}" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required /></label>
              <label>PIN code<input autoComplete="postal-code" name="pincode" inputMode="numeric" pattern="[0-9]{5,10}" value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} required /></label>
              <label className="wide-field">Address line 1<input autoComplete="address-line1" name="addressLine1" value={form.addressLine1} onChange={(e) => setForm({ ...form, addressLine1: e.target.value })} required /></label>
              <label className="wide-field">Apartment, suite, landmark <span className="optional-label">Optional</span><input autoComplete="address-line2" name="addressLine2" value={form.addressLine2} onChange={(e) => setForm({ ...form, addressLine2: e.target.value })} /></label>
              <label>City<input autoComplete="address-level2" name="city" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} required /></label>
              <label>State<input autoComplete="address-level1" name="state" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} required /></label>
              <label className="wide-field">Country<input autoComplete="country-name" name="country" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} required /></label>
            </div>
            <div className="address-form-actions">
              {editingId && <button type="button" className="address-cancel" onClick={resetForm}>Cancel edit</button>}
              <button type="submit" className="address-save" disabled={saving}>{saving ? "Saving..." : editingId ? "Save changes" : "Save address"}</button>
            </div>
          </form>
        </section>
      )}
    </main>
  );
};

export default AddAddress;
