import { useEffect, useState } from "react";

/** Tanggal dan jam berjalan dalam zona WITA (Asia/Makassar). */
export function useWitaNow() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  if (!now) return null;
  const tz = "Asia/Makassar";
  return {
    date: now.toLocaleDateString("id-ID", { timeZone: tz, weekday: "long", day: "numeric", month: "long", year: "numeric" }),
    time: now.toLocaleTimeString("id-ID", { timeZone: tz, hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).replace(/\./g, ":"),
  };
}
