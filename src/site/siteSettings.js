import { useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../firebase";
import { activeSalePercent } from "./saleLogic.js";
import { mergeSettings } from "./siteSettingsLogic.js";
import { DEFAULT_SETTINGS } from "./siteDefaults.js";

export { DEFAULT_SETTINGS, mergeSettings };

export function useSiteSettings() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  useEffect(() => {
    let cancelled = false;
    const load = () =>
      getDoc(doc(db, "settings", "site"))
        .then((snap) => {
          if (!cancelled && snap.exists()) setSettings(mergeSettings(snap.data()));
        })
        .catch(() => {});
    load();
    // Checkout fires this when the server says prices changed (for example a sale just ended).
    window.addEventListener(SETTINGS_STALE_EVENT, load);
    return () => {
      cancelled = true;
      window.removeEventListener(SETTINGS_STALE_EVENT, load);
    };
  }, []);

  return settings;
}

export const SETTINGS_STALE_EVENT = "stickbe:settings-stale";

/** The sale percent right now. Re-checks every minute so a sale starts and ends on time. */
export function useSalePercent(settings) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);
  return activeSalePercent(settings.sale, now);
}
