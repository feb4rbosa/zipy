import { useEffect, useState } from "react";
const KEY = "convertapi_secret";
const EVT = "convertapi-key-change";
export const getApiKey = () => (typeof window === "undefined" ? "" : localStorage.getItem(KEY) ?? "");
export function setApiKey(v: string) {
  if (v) localStorage.setItem(KEY, v); else localStorage.removeItem(KEY);
  window.dispatchEvent(new Event(EVT));
}
export function useApiKey() {
  const [k, setK] = useState("");
  useEffect(() => {
    const u = () => setK(getApiKey());
    u(); window.addEventListener(EVT, u);
    return () => window.removeEventListener(EVT, u);
  }, []);
  return k;
}
