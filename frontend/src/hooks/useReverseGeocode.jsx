import { useState, useEffect, useRef } from "react";
import axios from "axios";

export const useReverseGeocode = (lat, lon, enabled = true, wait = 600) => {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const timer = useRef(null);
  const lastCoords = useRef({ lat: null, lon: null });

  useEffect(() => {
    if (!enabled) return;

    if (lat == null || lon == null) {
      setResult(null);
      setError(null);
      setLoading(false);
      return;
    }

    if (lastCoords.current.lat === lat && lastCoords.current.lon === lon) return;

    setLoading(true);
    setError(null);

    if (timer.current) clearTimeout(timer.current);

    timer.current = setTimeout(async () => {
      try {
        const res = await axios.get(
          "https://nominatim.openstreetmap.org/reverse",
          {
            params: {
              format: "jsonv2",
              lat,
              lon,
              addressdetails: 1,
              zoom: 10,
            },
            headers: {
              "Accept-Language": "en",
              "User-Agent": "ARC-PVT-Tool/1.0 (admin@arc.com)", // REQUIRED
            },
          }
        );

        const data = res.data;
        const address = data.address || {};

        const countryLabel = address.country || null;
        const countryCode = address.country_code
          ? address.country_code.toUpperCase()
          : null;

        const city =
          address.city ||
          address.town ||
          address.village ||
          address.hamlet ||
          address.county ||
          null;

        const region = address.state || address.region || null;

        const out = {
          countryLabel,
          countryCode,
          city,
          region,
          raw: data,
        };

        lastCoords.current = { lat, lon };
        setResult(out);
        setLoading(false);
      } catch (err) {
        setError(err);
        setLoading(false);
        setResult(null);
      }
    }, wait);

    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [lat, lon, enabled, wait]);

  return { loading, result, error };
};
