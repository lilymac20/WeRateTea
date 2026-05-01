"use client";

import { useEffect, useRef, useState } from "react";

export type SelectedShop = {
  google_place_id: string;
  name: string;
  address: string | null;
  city: string | null;
  lat: number | null;
  lng: number | null;
};

type Props = {
  apiKey: string | undefined;
  onChange: (shop: SelectedShop | null) => void;
};

function cityFromFormatted(formatted?: string | null): string | null {
  if (!formatted) return null;
  const parts = formatted.split(", ");
  return parts.length >= 3 ? parts[1] : null;
}

export default function ShopAutocomplete({ apiKey, onChange }: Props) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [ready, setReady] = useState(false);
  const [manual, setManual] = useState(!apiKey);

  useEffect(() => {
    if (!apiKey) return;

    if ((window as any).google?.maps?.places) {
      setReady(true);
      return;
    }

    function handleLoad() {
      setReady(true);
    }

    let script = document.getElementById("google-maps-script") as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement("script");
      script.id = "google-maps-script";
      script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places`;
      script.async = true;
      document.head.appendChild(script);
    }

    script.addEventListener("load", handleLoad);
    return () => {
      script!.removeEventListener("load", handleLoad);
    };
  }, [apiKey]);

  useEffect(() => {
    if (!ready || !inputRef.current) return;
    const ac = new (window as any).google.maps.places.Autocomplete(inputRef.current, {
      types: ["establishment"],
      fields: ["place_id", "name", "formatted_address", "geometry", "address_components"],
    });
    const listener = ac.addListener("place_changed", () => {
      const place = ac.getPlace();
      if (!place?.place_id) {
        onChange(null);
        return;
      }

      const components: any[] = place.address_components ?? [];
      const city =
        components.find((c) => c.types.includes("locality"))?.long_name ??
        components.find((c) => c.types.includes("sublocality_level_1"))?.long_name ??
        components.find((c) => c.types.includes("administrative_area_level_3"))?.long_name ??
        cityFromFormatted(place.formatted_address) ??
        null;

      onChange({
        google_place_id: place.place_id,
        name: place.name || place.formatted_address || "Unnamed shop",
        address: place.formatted_address || null,
        city,
        lat: place.geometry?.location?.lat() ?? null,
        lng: place.geometry?.location?.lng() ?? null,
      });
    });
    return () => {
      (window as any).google.maps.event.removeListener(listener);
    };
  }, [ready, onChange]);

  if (manual) {
    return (
      <ManualShopFields
        onChange={onChange}
        hint={apiKey ? undefined : "Set NEXT_PUBLIC_GOOGLE_MAPS_API_KEY to enable autocomplete."}
      />
    );
  }

  return (
    <div className="space-y-2">
      <input
        ref={inputRef}
        type="text"
        placeholder="Search for a shop…"
        className="w-full rounded border border-stone-300 px-3 py-2"
      />
      <button
        type="button"
        className="text-xs text-stone-500 underline"
        onClick={() => setManual(true)}
      >
        Can&apos;t find it? Enter manually
      </button>
    </div>
  );
}

function ManualShopFields({
  onChange,
  hint,
}: {
  onChange: (s: SelectedShop | null) => void;
  hint?: string;
}) {
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");

  useEffect(() => {
    if (!name.trim()) {
      onChange(null);
      return;
    }
    onChange({
      google_place_id: `manual:${name.trim().toLowerCase()}|${address.trim().toLowerCase()}`,
      name: name.trim(),
      address: address.trim() || null,
      city: city.trim() || null,
      lat: null,
      lng: null,
    });
  }, [name, address, city, onChange]);

  return (
    <div className="space-y-2">
      {hint && <p className="text-xs text-stone-500">{hint}</p>}
      <input
        type="text"
        placeholder="Shop name"
        className="w-full rounded border border-stone-300 px-3 py-2"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <input
        type="text"
        placeholder="City (optional)"
        className="w-full rounded border border-stone-300 px-3 py-2"
        value={city}
        onChange={(e) => setCity(e.target.value)}
      />
      <input
        type="text"
        placeholder="Address (optional)"
        className="w-full rounded border border-stone-300 px-3 py-2"
        value={address}
        onChange={(e) => setAddress(e.target.value)}
      />
    </div>
  );
}
