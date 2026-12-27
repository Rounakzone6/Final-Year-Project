import { useContext, useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import AppContext from "@/contexts/AppContext";
import { toast } from "react-hot-toast";
import { FaEarthAsia } from "react-icons/fa6";
import { MdVerifiedUser } from "react-icons/md";
import { GoUnverified } from "react-icons/go";
import {
  FaDirections,
  FaEdit,
  FaPlus,
  FaTrash,
  FaPhoneAlt,
  FaMapMarkerAlt,
  FaInfoCircle,
} from "react-icons/fa";

const CollegeDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [college, setCollege] = useState(null);
  const [localLoading, setLocalLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editForm, setEditForm] = useState({
    name: "",
    city: "",
    phone: "",
    url: "",
    about: "",
    lat: "",
    lng: "",
    address: "",
    image: "",
  });
  const { token, role, backendUrl, setCollegeList } = useContext(AppContext);

  useEffect(() => {
    const fetchCollege = async () => {
      try {
        setLocalLoading(true);
        const response = await axios(`${backendUrl}/college/${id}`);
        if (response.data.success) {
          const data = response.data.college;
          setCollege(data);
          setEditForm({
            name: data.name || "",
            city: data.city?.name || "",
            phone: String(data.phone || ""),
            url: data.url || "",
            about: data.about || "",
            lat: String(data.locations?.coordinates?.[1] ?? ""),
            lng: String(data.locations?.coordinates?.[0] ?? ""),
            address: data.locations?.address || "",
            image: data.image || "",
          });
        } else {
          toast.error(response.data.message || "College not found");
        }
      } catch (error) {
        toast.error(
          error.response?.data?.message || "Could not load college profile"
        );
      } finally {
        setLocalLoading(false);
      }
    };
    if (backendUrl && id) fetchCollege();
  }, [id, backendUrl]);

  const removeCollege = async (collegeId) => {
    if (
      !window.confirm(
        "Are you sure you want to remove this college? This will not delete associated hostels/messes."
      )
    )
      return;
    try {
      const res = await axios.delete(`${backendUrl}/college/delete/${collegeId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        toast.success("College removed successfully");
        setCollegeList((prev) => prev.filter((item) => item._id !== collegeId));
        navigate("/college");
      } else {
        toast.error(res.data.message || "Failed to remove college");
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    }
  };

  const verifyCollege = async (collegeId) => {
    try {
      const res = await axios.patch(
        `${backendUrl}/college/verify/${collegeId}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data.success) {
        toast.success(res.data.message);
        setCollege((prev) => (prev ? { ...prev, isVerified: true } : prev));
        setCollegeList((prev) =>
          prev.map((item) =>
            item._id === collegeId ? { ...item, isVerified: true } : item
          )
        );
      } else {
        toast.error(res.data.message);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    }
  };

  const unVerifyCollege = async (collegeId) => {
    try {
      const res = await axios.patch(
        `${backendUrl}/college/unverify/${collegeId}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data.success) {
        toast.success(res.data.message);
        setCollege((prev) => (prev ? { ...prev, isVerified: false } : prev));
        setCollegeList((prev) =>
          prev.map((item) =>
            item._id === collegeId ? { ...item, isVerified: false } : item
          )
        );
      } else {
        toast.error(res.data.message);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    }
  };

  const handleEditSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await axios.patch(
        `${backendUrl}/college/update/${id}`,
        editForm,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data.success) {
        const updated = res.data.college || res.data.data;
        toast.success(res.data.message || "College updated");
        setCollege(updated);
        setCollegeList((prev) =>
          prev.map((item) => (item._id === id ? updated : item))
        );
        setIsEditing(false);
      } else {
        toast.error(res.data.message || "Update failed");
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    } finally {
      setSaving(false);
    }
  };

  const openInMaps = (coordinates) => {
    if (!Array.isArray(coordinates) || coordinates.length < 2) {
      toast.error("Coordinates unavailable");
      return;
    }
    const url = `https://www.google.com/maps?q=${coordinates[1]},${coordinates[0]}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  if (localLoading)
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );

  if (!college)
    return (
      <div className="p-20 text-center font-bold text-slate-400">
        College profile not found.
      </div>
    );

  const safeWebsiteUrl = college.url
    ? college.url.startsWith("http")
      ? college.url
      : `https://${college.url}`
    : null;

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-8">
      <div className="mb-8">
        <h1 className="text-4xl font-black text-slate-900 tracking-tight">
          {college.name}
        </h1>
        <div className="flex items-center gap-2 mt-2 text-blue-600 font-bold uppercase text-xs tracking-widest">
          <FaMapMarkerAlt />
          <span>{college.city?.name || "N/A"}</span>
        </div>
      </div>

      {isEditing && (
        <form
          onSubmit={handleEditSave}
          className="mb-8 bg-white p-6 rounded-3xl border border-blue-100 shadow-sm space-y-4"
        >
          <h2 className="text-lg font-bold text-slate-900">Edit College</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              className="px-4 py-2.5 border border-slate-200 rounded-xl"
              placeholder="College Name"
              value={editForm.name}
              onChange={(e) =>
                setEditForm((prev) => ({ ...prev, name: e.target.value }))
              }
              required
            />
            <input
              className="px-4 py-2.5 border border-slate-200 rounded-xl"
              placeholder="City"
              value={editForm.city}
              onChange={(e) =>
                setEditForm((prev) => ({ ...prev, city: e.target.value }))
              }
              required
            />
            <input
              className="px-4 py-2.5 border border-slate-200 rounded-xl"
              placeholder="Phone"
              value={editForm.phone}
              onChange={(e) =>
                setEditForm((prev) => ({ ...prev, phone: e.target.value }))
              }
              required
            />
            <input
              className="px-4 py-2.5 border border-slate-200 rounded-xl"
              placeholder="Website URL"
              value={editForm.url}
              onChange={(e) =>
                setEditForm((prev) => ({ ...prev, url: e.target.value }))
              }
              required
            />
            <input
              className="px-4 py-2.5 border border-slate-200 rounded-xl"
              placeholder="Latitude"
              value={editForm.lat}
              onChange={(e) =>
                setEditForm((prev) => ({ ...prev, lat: e.target.value }))
              }
              required
            />
            <input
              className="px-4 py-2.5 border border-slate-200 rounded-xl"
              placeholder="Longitude"
              value={editForm.lng}
              onChange={(e) =>
                setEditForm((prev) => ({ ...prev, lng: e.target.value }))
              }
              required
            />
            <input
              className="px-4 py-2.5 border border-slate-200 rounded-xl md:col-span-2"
              placeholder="Image URL"
              value={editForm.image}
              onChange={(e) =>
                setEditForm((prev) => ({ ...prev, image: e.target.value }))
              }
              required
            />
            <input
              className="px-4 py-2.5 border border-slate-200 rounded-xl md:col-span-2"
              placeholder="Address"
              value={editForm.address}
              onChange={(e) =>
                setEditForm((prev) => ({ ...prev, address: e.target.value }))
              }
              required
            />
            <textarea
              rows={3}
              className="px-4 py-2.5 border border-slate-200 rounded-xl md:col-span-2"
              placeholder="About"
              value={editForm.about}
              onChange={(e) =>
                setEditForm((prev) => ({ ...prev, about: e.target.value }))
              }
              required
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="px-5 py-2.5 rounded-xl border border-slate-200 font-bold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-blue-600 text-white font-bold disabled:bg-slate-400"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 space-y-6">
          <div className="relative group">
            <img
              className="w-full h-80 object-cover rounded-3xl shadow-2xl shadow-blue-100 ring-4 ring-white"
              src={
                college.image ||
                "https://via.placeholder.com/400x300?text=No+Image+Available"
              }
              alt={college.name}
              loading="lazy"
            />
            <div
              className={`absolute top-4 right-4 bg-white/90 backdrop-blur px-3 py-1 rounded-full text-[10px] font-black uppercase ${
                college.isVerified ? "text-slate-800" : "text-red-800"
              }`}
            >
              {college.isVerified ? "Verified Campus" : "Unverified College"}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => openInMaps(college.locations?.coordinates)}
              className="flex items-center justify-center gap-2 bg-slate-900 text-white py-3 rounded-2xl font-bold hover:bg-slate-800 transition-all active:scale-95 text-sm"
            >
              <FaDirections /> Directions
            </button>
            {safeWebsiteUrl ? (
              <a
                href={safeWebsiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 bg-blue-600 text-white py-3 rounded-2xl font-bold hover:bg-blue-700 transition-all active:scale-95 text-sm"
              >
                <FaEarthAsia /> Website
              </a>
            ) : (
              <span className="flex items-center justify-center gap-2 bg-slate-200 text-slate-500 py-3 rounded-2xl font-bold text-sm">
                No Website
              </span>
            )}
          </div>
        </div>
        <div className="lg:col-span-2 space-y-8">
          <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6">
            <div>
              <label className="flex items-center gap-2 text-xs font-black text-slate-400 uppercase tracking-widest mb-2">
                <FaInfoCircle /> About Institution
              </label>
              <p className="text-slate-600 leading-relaxed text-lg">
                {college.about ||
                  "No description provided for this institution."}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-50">
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  Contact Support
                </label>
                <div className="flex items-center gap-2 text-slate-800 font-bold">
                  <FaPhoneAlt className="text-blue-500" /> {college.phone}
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  Campus Address
                </label>
                <p className="text-sm text-slate-600 font-medium">
                  {college.locations?.address}
                </p>
              </div>
            </div>
          </div>
          <div className="space-y-4">
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest px-2">
              Register Local Services
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <button
                onClick={() => navigate("/hostel/add")}
                className="flex flex-col items-center justify-center gap-2 p-6 bg-blue-50 text-blue-700 rounded-3xl border border-blue-100 hover:bg-blue-100 transition-all group"
              >
                <div className="bg-blue-600 text-white p-3 rounded-xl group-hover:scale-110 transition-transform">
                  <FaPlus />
                </div>
                <span className="font-bold text-sm">Add Hostel</span>
              </button>
              <button
                onClick={() => navigate("/pg/add")}
                className="flex flex-col items-center justify-center gap-2 p-6 bg-indigo-50 text-indigo-700 rounded-3xl border border-indigo-100 hover:bg-indigo-100 transition-all group"
              >
                <div className="bg-indigo-600 text-white p-3 rounded-xl group-hover:scale-110 transition-transform">
                  <FaPlus />
                </div>
                <span className="font-bold text-sm">Add Flat/Room</span>
              </button>
              <button
                onClick={() => navigate("/mess/add")}
                className="flex flex-col items-center justify-center gap-2 p-6 bg-emerald-50 text-emerald-700 rounded-3xl border border-emerald-100 hover:bg-emerald-100 transition-all group"
              >
                <div className="bg-emerald-600 text-white p-3 rounded-xl group-hover:scale-110 transition-transform">
                  <FaPlus />
                </div>
                <span className="font-bold text-sm">Add Mess</span>
              </button>
            </div>
          </div>
          <div className="flex flex-wrap justify-end gap-4 pt-6 border-t border-slate-100">
            <button
              onClick={() => setIsEditing((prev) => !prev)}
              className="flex items-center gap-2 px-6 py-3 border-2 border-slate-200 text-slate-600 font-bold rounded-2xl hover:bg-slate-50 transition-all"
            >
              <FaEdit /> {isEditing ? "Close Editor" : "Edit Profile"}
            </button>
            <button
              onClick={() => removeCollege(college._id)}
              className="flex items-center gap-2 px-6 py-3 bg-red-50 text-red-600 font-bold rounded-2xl hover:bg-red-600 hover:text-white transition-all shadow-sm"
            >
              <FaTrash /> Delete Record
            </button>

            {role === "superadmin" &&
              (college.isVerified ? (
                <button
                  onClick={() => unVerifyCollege(college._id)}
                  className="flex items-center gap-2 px-6 py-3 bg-blue-50 text-blue-500 font-bold rounded-2xl hover:bg-blue-600 hover:text-white transition-all shadow-sm"
                >
                  <span className="flex gap-1 items-center">
                    <GoUnverified /> Unverify College
                  </span>
                </button>
              ) : (
                <button
                  onClick={() => verifyCollege(college._id)}
                  className="flex items-center gap-2 px-6 py-3 bg-green-50 text-green-600 font-bold rounded-2xl hover:bg-green-600 hover:text-white transition-all shadow-sm"
                >
                  <span className="flex gap-1 items-center">
                    <MdVerifiedUser /> Verify College
                  </span>
                </button>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CollegeDetails;
