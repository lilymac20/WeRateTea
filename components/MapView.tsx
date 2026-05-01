"use client";

import { GoogleMap, InfoWindowF, MarkerF, useJsApiLoader, type Libraries } from "@react-google-maps/api";
import { useMemo, useState } from "react";

export type ShopMarker = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  avg: number | null;
  count: number;
};

type Props = {
  apiKey: string | undefined;
  markers: ShopMarker[];
};

const containerStyle = { width: "100%", height: "70vh" };
const LIBRARIES: Libraries = ["places"];

export default function MapView({ apiKey, markers }: Props) {
  const { isLoaded } = useJsApiLoader({
    googleMapsApiKey: apiKey ?? "",
    libraries: LIBRARIES,
  });

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const hoveredMarker = markers.find((m) => m.id === hoveredId) ?? null;

  const center = useMemo(() => {
    if (markers.length === 0) return { lat: 37.7749, lng: -122.4194 }; // SF default
    const lat = markers.reduce((s, m) => s + m.lat, 0) / markers.length;
    const lng = markers.reduce((s, m) => s + m.lng, 0) / markers.length;
    return { lat, lng };
  }, [markers]);

  if (!apiKey) {
    return (
      <div className="rounded border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        Set <code>NEXT_PUBLIC_GOOGLE_MAPS_API_KEY</code> to render the map.
      </div>
    );
  }
  if (!isLoaded) return <div className="text-stone-500">Loading map…</div>;

  return (
    <GoogleMap mapContainerStyle={containerStyle} center={center} zoom={markers.length ? 12 : 4}>
      {markers.map((m) => (
        <MarkerF
          key={m.id}
          position={{ lat: m.lat, lng: m.lng }}
          onMouseOver={() => setHoveredId(m.id)}
          onMouseOut={() => setHoveredId(null)}
        />
      ))}
      {hoveredMarker && (
        <InfoWindowF
          position={{ lat: hoveredMarker.lat, lng: hoveredMarker.lng }}
          options={{ disableAutoPan: true }}
        >
          <div className="text-sm">
            <div className="font-semibold text-stone-800">{hoveredMarker.name}</div>
            {hoveredMarker.avg != null && (
              <div className="text-stone-500">
                {hoveredMarker.avg.toFixed(1)}/5 · {hoveredMarker.count} rating{hoveredMarker.count !== 1 ? "s" : ""}
              </div>
            )}
          </div>
        </InfoWindowF>
      )}
    </GoogleMap>
  );
}
