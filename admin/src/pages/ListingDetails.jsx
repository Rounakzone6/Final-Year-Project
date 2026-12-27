import { useContext, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-hot-toast";
import axios from "axios";
import { MdVerifiedUser } from "react-icons/md";
import { GoUnverified } from "react-icons/go";
import {
  FaArrowLeft,
  FaDirections,
  FaMapMarkerAlt,
  FaPhoneAlt,
  FaRupeeSign,
  FaTrash,
  FaUniversity,
} from "react-icons/fa";
import AppContext from "@/contexts/AppContext";

const CONFIG = {
  hostel: {
    label: "Hostel",
    endpoint: "hostel",
    listRoute: "/hostel",
    dataKey: "hostel",
    setterKey: "setHostelList",
  },
  pg: {
    label: "PG / Flat",
    endpoint: "pg",
    listRoute: "/pg",
    dataKey: "pg",
    setterKey: "setPgList",
  },
  mess: {
    label: "Mess / Canteen",
    endpoint: "mess",
    listRoute: "/mess",
    dataKey: "mess",
    setterKey: "setMessList",
  },
};

const ListingDetails = ({ type }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const context = useContext(AppContext);
  const { backendUrl, token, role } = context;
  const meta = CONFIG[type];
  const updateList = context[meta.setterKey];

  const [item, setItem] = useState(null);
  const [localLoading, setLocalLoading] = useState(true);

  useEffect(() => {
    const fetchDetails = async () => {
      try {
        setLocalLoading(true);
        const res = await axios.get(`${backendUrl}/${meta.endpoint}/${id}`);
        if (res.data.success) {
          setItem(res.data[meta.dataKey]);
        } else {
          toast.error(res.data.message || `${meta.label} not found`);
        }
      } catch (error) {
        toast.error(error.response?.data?.message || error.message);
      } finally {
        setLocalLoading(false);
      }
    };
    if (backendUrl && id) fetchDetails();
  }, [backendUrl, id, meta.endpoint, meta.dataKey, meta.label]);

  const handleDelete = async () => {
    if (!window.confirm(`Delete this ${meta.label}? This cannot be undone.`))
      return;
    try {
      const res = await axios.delete(
        `${backendUrl}/${meta.endpoint}/delete/${id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data.success) {
        toast.success(res.data.message || `${meta.label} deleted`);
        updateList((prev) => prev.filter((entry) => entry._id !== id));
        navigate(meta.listRoute);
      } else {
        toast.error(res.data.message || "Delete failed");
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    }
  };

  const handleToggleVerify = async (verify) => {
    const action = verify ? "verify" : "unverify";
    try {
      const res = await axios.patch(
        `${backendUrl}/${meta.endpoint}/${action}/${id}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data.success) {
        toast.success(res.data.message);
        setItem((prev) => (prev ? { ...prev, isVerified: verify } : prev));
        updateList((prev) =>
          prev.map((entry) =>
            entry._id === id ? { ...entry, isVerified: verify } : entry
          )
        );
      } else {
        toast.error(res.data.message || "Action failed");
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    }
  };

  const openInMaps = () => {
    const coords = item?.locations?.coordinates;
    if (!Array.isArray(coords) || coords.length < 2) {
      toast.error("Coordinates unavailable for this listing");
      return;
    }
    window.open(
      `https://www.google.com/maps?q=${coords[1]},${coords[0]}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  if (localLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (!item) {
    return (
      <div className="p-20 text-center font-bold text-slate-400">
        {meta.label} not found.
      </div>
    );
  }

  const images = Array.isArray(item.image) ? item.image : [];

  return (
    <div className="max-w-5xl mx-auto p-4 md:p-8 space-y-6">
      <button
        type="button"
        onClick={() => navigate(meta.listRoute)}
        className="inline-flex items-center gap-2 text-sm font-bold text-slate-600 hover:text-slate-900"
      >
        <FaArrowLeft /> Back to {meta.label}s
      </button>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900">{item.name}</h1>
          <div className="flex flex-wrap items-center gap-4 mt-2 text-sm font-semibold text-slate-500">
            <span className="inline-flex items-center gap-1 capitalize">
              <FaMapMarkerAlt className="text-blue-500" />
              {item.city?.name || "N/A"}
            </span>
            <span className="inline-flex items-center gap-1">
              <FaUniversity className="text-indigo-500" />
              {item.college?.name || "Independent"}
            </span>
          </div>
        </div>
        <span
          className={`w-fit px-4 py-1.5 rounded-full text-xs font-black uppercase ${
            item.isVerified
              ? "bg-emerald-50 text-emerald-700"
              : "bg-red-50 text-red-700"
          }`}
        >
          {item.isVerified ? "Verified" : "Unverified"}
        </span>
      </div>

      {images.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {images.map((src, idx) => (
            <img
              key={idx}
              src={src}
              alt={`${item.name} ${idx + 1}`}
              className="w-full h-56 object-cover rounded-2xl border border-slate-100 shadow-sm"
            />
          ))}
        </div>
      )}

      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
            Monthly Price
          </p>
          <p className="text-xl font-black text-emerald-600 inline-flex items-center gap-1 mt-1">
            <FaRupeeSign size={14} /> {item.price}
          </p>
        </div>
        <div>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
            Phone
          </p>
          <p className="text-base font-bold text-slate-800 inline-flex items-center gap-2 mt-1">
            <FaPhoneAlt size={12} className="text-blue-500" /> {item.phone}
          </p>
        </div>
        <div>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
            Food Type
          </p>
          <p className="text-base font-bold text-slate-800 mt-1">
            {item.nonveg ? "Veg & Non-Veg" : "Pure Veg"}
          </p>
        </div>
        {item.gender && (
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
              Gender
            </p>
            <p className="text-base font-bold text-slate-800 capitalize mt-1">
              {item.gender}
            </p>
          </div>
        )}
        <div className="sm:col-span-2 lg:col-span-4 pt-3 border-t border-slate-100">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
            Address
          </p>
          <p className="text-sm text-slate-600 mt-1">
            {item.locations?.address || "N/A"}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap justify-end gap-3">
        <button
          type="button"
          onClick={openInMaps}
          className="inline-flex items-center gap-2 px-6 py-3 bg-slate-900 text-white font-bold rounded-2xl hover:bg-slate-800 transition-all"
        >
          <FaDirections /> Directions
        </button>

        {role === "superadmin" &&
          (item.isVerified ? (
            <button
              type="button"
              onClick={() => handleToggleVerify(false)}
              className="inline-flex items-center gap-2 px-6 py-3 bg-blue-50 text-blue-600 font-bold rounded-2xl hover:bg-blue-600 hover:text-white transition-all"
            >
              <GoUnverified /> Unverify
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleToggleVerify(true)}
              className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-50 text-emerald-600 font-bold rounded-2xl hover:bg-emerald-600 hover:text-white transition-all"
            >
              <MdVerifiedUser /> Verify
            </button>
          ))}

        <button
          type="button"
          onClick={handleDelete}
          className="inline-flex items-center gap-2 px-6 py-3 bg-red-50 text-red-600 font-bold rounded-2xl hover:bg-red-600 hover:text-white transition-all"
        >
          <FaTrash /> Delete Record
        </button>
      </div>
    </div>
  );
};

export default ListingDetails;
