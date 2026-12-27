export const getWhatsappUrl = (phone) => {
  const digits = String(phone || "").replace(/\D/g, "");
  if (!digits) return null;
  const formatted = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${formatted}`;
};

export const getSafeWebsiteUrl = (url) => {
  if (!url || typeof url !== "string") return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) && !/^https?:\/\//i.test(trimmed)) {
    return null;
  }
  const candidate = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.href;
  } catch {
    return null;
  }
};

export const getMapsUrl = (coordinates, directions = false) => {
  if (!Array.isArray(coordinates) || coordinates.length < 2) return null;
  const [lng, lat] = coordinates;
  if (!Number.isFinite(Number(lat)) || !Number.isFinite(Number(lng))) {
    return null;
  }
  return directions
    ? `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`
    : `https://www.google.com/maps?q=${lat},${lng}`;
};

export const formatGenderLabel = (gender) => {
  if (gender === "male") return "♂ Boys";
  if (gender === "female") return "♀ Girls";
  if (gender === "unisex") return "Unisex";
  return "All";
};
