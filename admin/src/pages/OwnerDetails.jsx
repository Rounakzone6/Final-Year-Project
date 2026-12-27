import { useContext, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-hot-toast";
import axios from "axios";
import {
  FaArrowLeft,
  FaCheckCircle,
  FaExclamationCircle,
  FaPhoneAlt,
  FaTrashAlt,
  FaUserShield,
} from "react-icons/fa";
import AppContext from "@/contexts/AppContext";

const OwnerDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { backendUrl, token, setOwnerList } = useContext(AppContext);
  const [owner, setOwner] = useState(null);
  const [localLoading, setLocalLoading] = useState(true);

  useEffect(() => {
    const fetchOwner = async () => {
      try {
        setLocalLoading(true);
        const res = await axios.get(`${backendUrl}/owner/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.data.success) {
          setOwner(res.data.owner);
        } else {
          toast.error(res.data.message || "Owner not found");
        }
      } catch (error) {
        toast.error(error.response?.data?.message || error.message);
      } finally {
        setLocalLoading(false);
      }
    };
    if (token && backendUrl && id) fetchOwner();
  }, [id, backendUrl, token]);

  const handleVerify = async () => {
    try {
      const res = await axios.patch(
        `${backendUrl}/admin/verify/${id}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data.success) {
        toast.success(res.data.message || "Owner verified");
        setOwner((prev) => (prev ? { ...prev, verified: true } : prev));
        setOwnerList((prev) =>
          prev.map((item) =>
            item._id === id ? { ...item, verified: true } : item
          )
        );
      } else {
        toast.error(res.data.message || "Failed to verify owner");
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Remove this owner request?")) return;
    try {
      const res = await axios.delete(`${backendUrl}/owner/delete/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        toast.success(res.data.message || "Request removed");
        setOwnerList((prev) => prev.filter((item) => item._id !== id));
        navigate("/owner");
      } else {
        toast.error(res.data.message || "Failed to remove request");
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    }
  };

  if (localLoading) {
    return (
      <div className="p-20 text-center text-slate-400 font-medium">
        Loading owner request...
      </div>
    );
  }

  if (!owner) {
    return (
      <div className="p-20 text-center text-slate-400 font-bold">
        Owner request not found.
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto p-4 md:p-8">
      <button
        type="button"
        onClick={() => navigate("/owner")}
        className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-slate-600 hover:text-slate-900"
      >
        <FaArrowLeft /> Back to Owner Requests
      </button>

      <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-6 md:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl">
              <FaUserShield size={22} />
            </div>
            <div>
              <h1 className="text-2xl font-black text-slate-900">{owner.name}</h1>
              <p className="text-xs text-slate-400 uppercase font-bold tracking-widest">
                Property Owner Request
              </p>
            </div>
          </div>

          {owner.verified ? (
            <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-50 text-emerald-600 text-xs font-bold">
              <FaCheckCircle /> Verified
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-amber-50 text-amber-600 text-xs font-bold">
              <FaExclamationCircle /> Pending Review
            </span>
          )}
        </div>

        <div className="p-4 bg-slate-50 rounded-2xl flex items-center gap-3">
          <FaPhoneAlt className="text-blue-600" />
          <span className="font-bold text-slate-800">{owner.phone}</span>
        </div>

        <div className="flex flex-wrap justify-end gap-3 pt-4 border-t border-slate-100">
          {!owner.verified && (
            <button
              type="button"
              onClick={handleVerify}
              className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-600 text-white font-bold rounded-2xl hover:bg-emerald-700 transition-all"
            >
              <FaCheckCircle /> Verify Owner
            </button>
          )}
          <button
            type="button"
            onClick={handleDelete}
            className="inline-flex items-center gap-2 px-6 py-3 bg-red-50 text-red-600 font-bold rounded-2xl hover:bg-red-600 hover:text-white transition-all"
          >
            <FaTrashAlt /> Reject / Delete
          </button>
        </div>
      </div>
    </div>
  );
};

export default OwnerDetails;
