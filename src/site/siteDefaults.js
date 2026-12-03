import { DEFAULT_SALE } from "./saleLogic.js";
import { DEFAULT_FEES } from "../shop/deliveryFees.js";

export const DEFAULT_SETTINGS = {
  announcement: "No COD available — prepayment required for all orders",
  heroEyebrow: "Handmade with love",
  heroTitle: "Bringing little *joys* to your everyday.",
  heroSubtitle:
    "Cute homegrown stickers, washi tapes, memo pads, bookmarks and stationery — made with love, just for you.",
  trustItems: [
    { title: "Handmade with love", text: "Every piece is made by hand." },
    { title: "Packed by hand", text: "Every order is packed with care, big or small." },
    { title: "Bulk orders welcome", text: "Need a larger quantity? We ship bulk orders too." },
    { title: "Prepaid orders", text: "No COD. Prepayment is required on all orders." },
    { title: "Simple delivery", text: "Flat ₹50 delivery, ₹20 within Agra. Minimum order ₹99." },
  ],
  storyEyebrow: "Our story",
  storyTitle: "A little about us",
  storyText:
    "StickBe started as a small passion project — handmade stickers, washi tapes, and stationery made with a lot of love and zero shortcuts. Every order is packed by hand, big or small. Thank you for supporting something small and homegrown.",
  instagramHandle: "stickbe.co",
  instagramUrl: "https://instagram.com/stickbe.co",
  contactEmail: "stickbe.co@gmail.com",
  phone: "",
  whatsapp: "",
  shippingNote: "",
  announcementOn: true,
  footerTagline: "Good things take time.",
  sale: DEFAULT_SALE,
  seoTitle: "",
  seoDescription: "",
  seoImage: "",
  deliveryFeeAgra: DEFAULT_FEES.agra,
  deliveryFeeOther: DEFAULT_FEES.other,
};
