import { useContext, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";
import { toast } from "react-hot-toast";
import AppContext from "@/contexts/AppContext";
import PlaceMap from "@/components/PlaceMap";
import {
  FaPhoneAlt,
  FaMapMarkerAlt,
  FaWhatsapp,
  FaGraduationCap,
  FaDirections,
} from "react-icons/fa";
import Review from "@/components/Review";
import { getMapsUrl, getWhatsappUrl } from "@/utils/links";

const HostelDetails = () => {
  const { id } = useParams();
  const [hostel, setHostel] = useState(null);
  const [mainImage, setMainImage] = useState("");
  const [localLoading, setLocalLoading] = useState(true);
  const { backendUrl } = useContext(AppContext);

  useEffect(() => {
    const fetchHostel = async () => {
      try {
        setLocalLoading(true);
        const response = await axios(`${backendUrl}/hostel/${id}`);
        if (response.data.success) {
          const data = response.data.hostel;
          setHostel(data);
          if (data.image?.length > 0) setMainImage(data.image[0]);
        }
      } catch (error) {
        console.error("Error fetching hostel details:", error);
      } finally {
        setLocalLoading(false);
      }
    };
    fetchHostel();
  }, [id, backendUrl]);

  const openInMaps = () => {
    const url = getMapsUrl(hostel?.locations?.coordinates);
    if (!url) {
      toast.error("Location coordinates unavailable");
      return;
    }
    window.open(url, "_blank", "noopener,noreferrer");
  };

  if (localLoading)
    return (
      <div className="p-20 text-center animate-pulse text-gray-500">
        Loading Hostel Details...
      </div>
    );
  if (!hostel) return <div className="p-10 text-center">Hostel not found.</div>;

  return (
    <div className="max-w-6xl mx-auto p-4 mb-20">
      <div className="mb-6">
        <h1 className="text-4xl font-extrabold text-gray-900 capitalize flex items-center gap-2">
          {hostel.name}
        </h1>
        <div className="flex flex-wrap gap-4 mt-2 text-gray-600">
          <span className="flex items-center gap-1">
            <FaGraduationCap className="text-blue-600" />{" "}
            {hostel?.college?.name}
          </span>
          <span className="flex capitalize items-center gap-1">
            <FaMapMarkerAlt className="text-red-500" /> {hostel?.city?.name}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        <div className="space-y-4">
          <div className="overflow-hidden rounded-3xl shadow-2xl bg-gray-100">
            <img
              className="w-full h-112.5 object-cover hover:scale-105 transition-transform duration-700"
              src={mainImage}
              alt={hostel.name}
              loading="lazy"
            />
          </div>
          <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
            {hostel.image?.map((item, index) => (
              <img
                key={index}
                onClick={() => setMainImage(item)}
                src={item}
                loading="lazy"
                className={`w-24 h-24 min-w-24 object-cover cursor-pointer rounded-xl border-4 transition-all ${
                  mainImage === item
                    ? "border-blue-600 scale-95"
                    : "border-transparent opacity-70"
                }`}
                alt="thumbnail"
              />
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-6">
          <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-sm text-gray-400 uppercase tracking-widest font-bold">
                  Monthly Rent
                </p>
                <p className="text-4xl font-black text-blue-600">
                  ₹{hostel.price}
                  <span className="text-lg font-normal text-gray-500">/mo</span>
                </p>
              </div>
              <span
                className={`px-4 py-2 rounded-2xl font-bold text-sm ${
                  hostel.gender === "male"
                    ? "bg-blue-50 text-blue-600"
                    : "bg-pink-50 text-pink-600"
                }`}
              >
                {hostel.gender === "male" ? "♂ Boys Only" : "♀ Girls Only"}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-4">
              <div className="p-4 bg-gray-50 rounded-2xl">
                <p className="text-xs text-gray-500">Food Preference</p>
                <p
                  className={`font-bold ${
                    hostel.nonveg ? "text-red-600" : "text-green-600"
                  }`}
                >
                  {hostel.nonveg ? "Non-Vegetarian" : "Pure Vegetarian"}
                </p>
              </div>
              <div className="p-4 bg-gray-50 rounded-2xl">
                <p className="text-xs text-gray-500">Contact Person</p>
                <p className="font-bold text-gray-800">Owner/Manager</p>
              </div>
            </div>

            <p className="text-gray-600 leading-relaxed">
              <span className="font-bold block text-gray-900">Address:</span>
              {hostel.locations?.address || hostel.address}
            </p>
          </div>

          <div className="overflow-hidden shadow-inner border border-gray-100 h-50 rounded-3xl relative">
            <div className="absolute top-4 left-4 z-10 bg-white px-3 py-1 rounded-full shadow-md text-xs font-bold">
              Explore Surroundings
            </div>
            <PlaceMap
              center={{
                lng: hostel.locations?.coordinates?.[0],
                lat: hostel.locations?.coordinates?.[1],
              }}
            />
          </div>
        </div>
      </div>
      <Review type="hostel" entityId={id} />
      <div className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-md border-t border-gray-200 p-4 z-50">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="hidden sm:block">
            <p className="text-xs text-gray-500 font-bold uppercase">
              Interested in this hostel?
            </p>
            <p className="font-bold text-gray-800">{hostel.name}</p>
          </div>
          <div className="flex md:gap-3 gap-1 w-full sm:w-auto">
            <button
              onClick={openInMaps}
              className="flex text-white justify-center gap-2 items-center bg-blue-600 md:px-6 md:py-3 px-4 py-2 rounded-2xl font-medium md:font-bold hover:bg-blue-700"
            >
              <FaDirections /> <span>Directions</span>
            </button>
            <a
              href={`tel:${hostel.phone}`}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-gray-900 text-white md:px-6 md:py-3 px-4 py-2 rounded-2xl font-medium md:font-bold hover:bg-black transition-all"
            >
              <FaPhoneAlt /> Call Now
            </a>
            {getWhatsappUrl(hostel.phone) && (
              <a
                href={getWhatsappUrl(hostel.phone)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-green-500 text-white md:px-6 md:py-3 px-4 py-2 rounded-2xl font-medium md:font-bold hover:bg-green-600 transition-all"
              >
                <FaWhatsapp className="text-xl" /> WhatsApp
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default HostelDetails;
