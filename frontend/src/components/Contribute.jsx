import { useContext, useEffect, useRef, useState } from "react";
import { toast } from "react-hot-toast";
import { RxCross2 } from "react-icons/rx";
import { FaCloudUploadAlt, FaMapMarkedAlt } from "react-icons/fa";
import axios from "axios";
import AppContext from "@/contexts/AppContext";
import ReCAPTCHA from "react-google-recaptcha";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ITEMS = ["College", "Hostel", "PG/Flat", "Canteen/Mess"];

const INITIAL_FORM = {
  name: "",
  city: "",
  phone: "",
  about: "",
  url: "",
  lat: "",
  lng: "",
  address: "",
  college: "",
  price: "",
  gender: "male",
  nonveg: "false",
};

const Contribute = ({ setContributing }) => {
  const [loading, setLoading] = useState(false);
  const [type, setType] = useState("College");
  const [captchaToken, setCaptchaToken] = useState("");
  const [imageFiles, setImageFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [formData, setFormData] = useState(INITIAL_FORM);

  const recaptchaRef = useRef(null);
  const fileInputRef = useRef(null);
  const { backendUrl } = useContext(AppContext);
  const recaptchaSiteKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY;

  useEffect(() => {
    return () => {
      previews.forEach((src) => URL.revokeObjectURL(src));
    };
  }, [previews]);

  const clearSelectedFiles = () => {
    previews.forEach((src) => URL.revokeObjectURL(src));
    setPreviews([]);
    setImageFiles([]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const resetCaptcha = () => {
    setCaptchaToken("");
    recaptchaRef.current?.reset();
  };

  const handleTabChange = (nextType) => {
    setType(nextType);
    clearSelectedFiles();
    if (nextType !== "PG/Flat" && formData.gender === "unisex") {
      setFormData((prev) => ({ ...prev, gender: "male" }));
    }
  };

  const onChangeHandler = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const onFileChange = (e) => {
    const files = Array.from(e.target.files || []);
    const maxCount = type === "College" ? 1 : 3;

    if (files.length > maxCount) {
      toast.error(
        type === "College"
          ? "Please select only one image for a college"
          : "You can upload a maximum of 3 images"
      );
      clearSelectedFiles();
      return;
    }

    const invalidType = files.find((file) => !file.type.startsWith("image/"));
    if (invalidType) {
      toast.error("Only image files are supported");
      clearSelectedFiles();
      return;
    }

    const tooLarge = files.find((file) => file.size > MAX_FILE_SIZE);
    if (tooLarge) {
      toast.error("Each image must be 5MB or smaller");
      clearSelectedFiles();
      return;
    }

    previews.forEach((src) => URL.revokeObjectURL(src));
    setImageFiles(files);
    setPreviews(files.map((file) => URL.createObjectURL(file)));
  };

  const onCaptchaChange = (value) => {
    setCaptchaToken(value || "");
  };

  const onSubmitHandler = async (e) => {
    e.preventDefault();

    if (!recaptchaSiteKey) {
      return toast.error("reCAPTCHA is not configured");
    }
    if (!captchaToken) {
      return toast.error("Please verify reCAPTCHA");
    }
    if (imageFiles.length === 0) {
      return toast.error("Please upload an image");
    }

    const lat = Number(formData.lat);
    const lng = Number(formData.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return toast.error("Enter valid numeric latitude and longitude");
    }

    const dataToSend = new FormData();
    dataToSend.append("name", formData.name.trim());
    dataToSend.append("city", formData.city.trim());
    dataToSend.append("phone", formData.phone.trim());
    dataToSend.append("lat", formData.lat);
    dataToSend.append("lng", formData.lng);
    dataToSend.append("address", formData.address.trim());
    dataToSend.append("recaptchaToken", captchaToken);

    if (type === "College") {
      dataToSend.append("url", formData.url.trim());
      dataToSend.append("about", formData.about.trim());
    } else {
      dataToSend.append("college", formData.college.trim());
      dataToSend.append("price", formData.price);
      dataToSend.append("nonveg", formData.nonveg);
      if (type === "Hostel" || type === "PG/Flat") {
        dataToSend.append("gender", formData.gender);
      }
    }

    imageFiles.forEach((file) => {
      dataToSend.append("image", file);
    });

    setLoading(true);
    try {
      const routeMap = {
        College: "college",
        Hostel: "hostel",
        "PG/Flat": "pg",
        "Canteen/Mess": "mess",
      };

      const response = await axios.post(
        `${backendUrl}/contribute/${routeMap[type]}/add`,
        dataToSend,
        { timeout: 60000 }
      );

      if (response.data.success) {
        toast.success(response.data.message);
        setContributing(false);
      } else {
        toast.error(response.data.message || "Submission failed");
        resetCaptcha();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Something went wrong");
      resetCaptcha();
    } finally {
      setLoading(false);
    }
  };

  const showGender = type === "Hostel" || type === "PG/Flat";

  return (
    <div className="fixed inset-0 z-100 flex items-center justify-center p-4 sm:p-6">
      <div
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
        onClick={() => setContributing(false)}
      ></div>

      <div className="relative w-full max-w-2xl bg-white rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in duration-300">
        <div className="sticky top-0 z-10 bg-white/80 backdrop-blur-md px-8 py-5 border-b border-slate-100 flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">
              Contribute
            </h2>
            <p className="text-[10px] font-bold text-blue-600 uppercase tracking-widest">
              Help fellow students find a home
            </p>
          </div>
          <button
            type="button"
            onClick={() => setContributing(false)}
            className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400 hover:text-slate-900"
          >
            <RxCross2 size={24} />
          </button>
        </div>

        <div className="overflow-y-auto p-6 md:p-8 custom-scrollbar">
          <div className="flex p-1.5 bg-slate-100 rounded-2xl mb-8">
            {ITEMS.map((item) => (
              <button
                type="button"
                key={item}
                onClick={() => handleTabChange(item)}
                className={`flex-1 py-2.5 text-xs font-bold uppercase tracking-tight rounded-xl transition-all ${
                  type === item
                    ? "bg-white text-blue-600 shadow-sm"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          <form onSubmit={onSubmitHandler} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2 space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase ml-1">
                  Entity Name
                </label>
                <input
                  className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all font-medium placeholder:text-slate-400"
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={onChangeHandler}
                  placeholder={`${type} Name`}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase ml-1">
                  City
                </label>
                <input
                  className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all font-medium placeholder:text-slate-400"
                  type="text"
                  name="city"
                  value={formData.city}
                  onChange={onChangeHandler}
                  placeholder="e.g. Lucknow"
                  required
                />
              </div>

              {type === "College" ? (
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-400 uppercase ml-1">
                    Official Website
                  </label>
                  <input
                    className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all font-medium placeholder:text-slate-400"
                    type="url"
                    value={formData.url}
                    onChange={onChangeHandler}
                    name="url"
                    placeholder="https://..."
                    required
                  />
                </div>
              ) : showGender ? (
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-400 uppercase ml-1">
                    Gender Specification
                  </label>
                  <select
                    name="gender"
                    value={formData.gender}
                    onChange={onChangeHandler}
                    className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all font-medium"
                  >
                    <option value="male">Boys / Male</option>
                    <option value="female">Girls / Female</option>
                    {type === "PG/Flat" && (
                      <option value="unisex">Unisex / Both</option>
                    )}
                  </select>
                </div>
              ) : null}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase ml-1">
                  Phone Number
                </label>
                <input
                  className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all font-medium placeholder:text-slate-400"
                  type="tel"
                  value={formData.phone}
                  onChange={onChangeHandler}
                  name="phone"
                  placeholder="10-digit phone number"
                  required
                />
              </div>

              {type !== "College" && (
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-400 uppercase ml-1">
                    Dietary Category
                  </label>
                  <select
                    name="nonveg"
                    value={formData.nonveg}
                    onChange={onChangeHandler}
                    className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all font-medium"
                  >
                    <option value="false">Vegetarian Only</option>
                    <option value="true">Non-Vegetarian Available</option>
                  </select>
                </div>
              )}
            </div>

            {type === "College" ? (
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase ml-1">
                  About the Institution
                </label>
                <textarea
                  name="about"
                  value={formData.about}
                  onChange={onChangeHandler}
                  className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all font-medium h-28 resize-none"
                  placeholder="Briefly describe the campus culture and facilities..."
                  required
                ></textarea>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2 space-y-1.5">
                  <label className="text-[10px] font-black text-slate-400 uppercase ml-1">
                    Nearby College/Landmark
                  </label>
                  <input
                    type="text"
                    value={formData.college}
                    onChange={onChangeHandler}
                    name="college"
                    placeholder="Closest University (Optional)"
                    className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all font-medium"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-400 uppercase ml-1">
                    Pricing (₹/mo)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.price}
                    onChange={onChangeHandler}
                    name="price"
                    placeholder="Monthly"
                    className="w-full px-5 py-3.5 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all font-medium"
                    required
                  />
                </div>
              </div>
            )}

            <div className="p-6 bg-blue-50/50 border border-blue-100 rounded-3xl space-y-4">
              <p className="text-[10px] font-black text-blue-600 uppercase flex items-center gap-2">
                <FaMapMarkedAlt /> Location Metadata
              </p>
              <div className="grid grid-cols-2 gap-3">
                <input
                  className="w-full px-4 py-2.5 bg-white border border-blue-100 rounded-xl outline-none text-sm font-medium focus:border-blue-400"
                  type="number"
                  step="any"
                  value={formData.lat}
                  onChange={onChangeHandler}
                  name="lat"
                  placeholder="Latitude"
                  required
                />
                <input
                  className="w-full px-4 py-2.5 bg-white border border-blue-100 rounded-xl outline-none text-sm font-medium focus:border-blue-400"
                  type="number"
                  step="any"
                  value={formData.lng}
                  onChange={onChangeHandler}
                  name="lng"
                  placeholder="Longitude"
                  required
                />
              </div>
              <input
                className="w-full px-4 py-2.5 bg-white border border-blue-100 rounded-xl outline-none text-sm font-medium focus:border-blue-400"
                type="text"
                value={formData.address}
                onChange={onChangeHandler}
                name="address"
                placeholder="Full Street Address"
                required
              />
            </div>

            <div className="space-y-3">
              <div className="flex justify-between items-end px-1">
                <label className="text-[10px] font-black text-slate-400 uppercase">
                  Gallery Upload
                </label>
                <span className="text-[10px] font-bold text-red-400">
                  {type === "College"
                    ? "Single Image Only"
                    : "Up to 3 Images Allowed"}
                </span>
              </div>

              <div className="relative border-2 border-dashed border-slate-200 rounded-3xl p-8 hover:bg-slate-50 hover:border-blue-400 transition-all group cursor-pointer">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple={type !== "College"}
                  onChange={onFileChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
                />
                <div className="flex flex-col items-center text-center space-y-2">
                  <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                    <FaCloudUploadAlt size={24} />
                  </div>
                  <p className="text-sm font-bold text-slate-600">
                    Drop images here or click to browse
                  </p>
                  <p className="text-[10px] text-slate-400 font-medium">
                    Supported formats: JPG, PNG, WEBP, GIF (Max 5MB per file)
                  </p>
                </div>
              </div>

              {previews.length > 0 && (
                <div className="flex gap-2 overflow-x-auto py-2 px-1">
                  {previews.map((src, i) => (
                    <img
                      key={i}
                      src={src}
                      className="h-16 w-16 object-cover rounded-xl border border-slate-200 shadow-sm"
                      alt="preview"
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-col items-center gap-6 py-4">
              {recaptchaSiteKey ? (
                <div className="scale-90 md:scale-100 origin-center">
                  <ReCAPTCHA
                    ref={recaptchaRef}
                    sitekey={recaptchaSiteKey}
                    onChange={onCaptchaChange}
                  />
                </div>
              ) : (
                <p className="text-xs font-semibold text-red-500">
                  reCAPTCHA site key is not configured.
                </p>
              )}

              <button
                type="submit"
                disabled={loading || !recaptchaSiteKey}
                className={`w-full py-4 rounded-2xl font-black uppercase tracking-widest text-sm shadow-xl transition-all active:scale-[0.98] ${
                  loading || !recaptchaSiteKey
                    ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                    : "bg-blue-600 text-white hover:bg-blue-700 shadow-blue-200"
                }`}
              >
                {loading ? "Processing..." : "Submit Contribution"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Contribute;
