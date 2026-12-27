import { useContext } from "react";
import { APIProvider, Map, AdvancedMarker } from "@vis.gl/react-google-maps";
import AppContext from "@/contexts/AppContext";

const PlaceMap = ({ center }) => {
  const { googleApiKey, mapId } = useContext(AppContext);
  const lat = Number(center?.lat);
  const lng = Number(center?.lng);
  const hasValidCenter = Number.isFinite(lat) && Number.isFinite(lng);

  if (!googleApiKey || !hasValidCenter) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-slate-100 text-slate-500 text-sm font-medium p-4 text-center">
        {hasValidCenter
          ? "Map preview unavailable (Google Maps API key not configured)."
          : "Location coordinates are unavailable for this listing."}
      </div>
    );
  }

  return (
    <APIProvider apiKey={googleApiKey}>
      <Map
        style={{ height: "100%", width: "100%" }}
        defaultCenter={{ lat, lng }}
        defaultZoom={15}
        mapId={mapId}
        gestureHandling="greedy"
        disableDefaultUI
      >
        <AdvancedMarker position={{ lat, lng }} />
      </Map>
    </APIProvider>
  );
};

export default PlaceMap;
