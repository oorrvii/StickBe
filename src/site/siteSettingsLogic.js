import { cleanSale } from "./saleLogic.js";
import { DEFAULT_SETTINGS } from "./siteDefaults.js";
import { feesFromSettings, refreshDeliveryText } from "../shop/deliveryFees.js";

export function mergeSettings(remote) {
  const merged = { ...DEFAULT_SETTINGS };
  if (!remote || typeof remote !== "object") return merged;
  for (const key of Object.keys(DEFAULT_SETTINGS)) {
    const value = remote[key];
    if (typeof DEFAULT_SETTINGS[key] === "string" && typeof value === "string" && value.trim() !== "") {
      merged[key] = value;
    } else if (Array.isArray(DEFAULT_SETTINGS[key]) && Array.isArray(value) && value.length > 0) {
      merged[key] = value.filter((v) => v && typeof v.title === "string" && v.title.trim() !== "");
    }
  }
  // Strings here may be cleared on purpose, so blank is a real value.
  for (const key of [
  "phone",
  "whatsapp",
  "shippingNote",
  "seoTitle",
  "seoDescription",
  "seoImage",
]){
    if (typeof remote[key] === "string") merged[key] = remote[key].trim();
  }
  merged.announcementOn = remote.announcementOn !== false;
  if (!merged.announcementOn) merged.announcement = "";
  merged.sale = cleanSale(remote.sale);
  if (merged.trustItems.length === 0) merged.trustItems = DEFAULT_SETTINGS.trustItems;
  const fees = feesFromSettings(remote);
  merged.deliveryFeeAgra = fees.agra;
  merged.deliveryFeeOther = fees.other;
  merged.trustItems = merged.trustItems.map((t) => ({ ...t, text: refreshDeliveryText(t.text || "", fees) }));
  return merged;
}

