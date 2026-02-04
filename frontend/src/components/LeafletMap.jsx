import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from "react-leaflet";
import { useEffect, useState } from "react";

export default function LeafletMap({ lat, lon, height = 320, onLocationSelected }) {
  const [markerPos, setMarkerPos] = useState(lat && lon ? [lat, lon] : null);

  // 🔄 Update marker & recenter when props change
  useEffect(() => {
    if (lat != null && lon != null) {
      setMarkerPos([lat, lon]);
    }
  }, [lat, lon]);

  function MapController() {
    const map = useMap();

    // Auto recenter when coordinates update
    useEffect(() => {
      if (lat != null && lon != null) {
        map.setView([lat, lon], map.getZoom());
      }
    }, [lat, lon, map]);

    // Handle click → update parent
    useMapEvents({
      click(e) {
        const { lat, lng } = e.latlng;
        setMarkerPos([lat, lng]);
        onLocationSelected?.(lat, lng);
      }
    });

    return null;
  }

  return (
    <div style={{ width: "100%", height }}>
      <MapContainer
        center={markerPos || [0, 0]}
        zoom={markerPos ? 8 : 2}
        style={{ width: "100%", height: "100%" }}
      >
        <MapController />
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {markerPos && (
          <Marker
            position={markerPos}
            draggable={true}
            eventHandlers={{
              dragend: (e) => {
                const { lat, lng } = e.target.getLatLng();
                setMarkerPos([lat, lng]);
                onLocationSelected?.(lat, lng);
              }
            }}
          />
        )}
      </MapContainer>
    </div>
  );
}
