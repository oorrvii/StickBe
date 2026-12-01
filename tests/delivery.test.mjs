import assert from "node:assert/strict";
import { DEFAULT_FEES, deliveryFeeFor, feeSentence, feeShort, feesFromSettings, refreshDeliveryText } from "../src/shop/deliveryFees.js";
import { mergeSettings } from "../src/site/siteSettingsLogic.js";
import { settingsToForm, validateSettings } from "../src/admin/settingsForm.js";
import { summarize } from "../src/cart/cartLogic.js";

assert.deepEqual(DEFAULT_FEES, { agra: 20, other: 50 });
assert.deepEqual(feesFromSettings({}), DEFAULT_FEES);
assert.deepEqual(feesFromSettings({ deliveryFeeAgra: 25, deliveryFeeOther: 60 }), { agra: 25, other: 60 });
assert.deepEqual(feesFromSettings({ deliveryFeeAgra: -1, deliveryFeeOther: "9" }), DEFAULT_FEES);
assert.equal(deliveryFeeFor(" AGRA ", { agra: 25, other: 60 }), 25);
assert.equal(deliveryFeeFor("Delhi", { agra: 25, other: 60 }), 60);
assert.equal(feeSentence({ agra: 20, other: 50 }), "Flat ₹50 delivery, ₹20 within Agra.");
assert.equal(feeShort({ agra: 20, other: 50 }), "₹50, or ₹20 within Agra");
assert.equal(feeSentence({ agra: 40, other: 40 }), "Flat ₹40 delivery.");
assert.equal(feeSentence({ agra: 0, other: 50 }), "Flat ₹50 delivery, free within Agra.");
assert.equal(refreshDeliveryText("Flat ₹40 delivery, ₹20 within Agra. Minimum order ₹99.", { agra: 20, other: 50 }), "Flat ₹50 delivery, ₹20 within Agra. Minimum order ₹99.");

// cart totals follow the fees
const lines = [{ unit: 100, qty: 2 }];
assert.equal(summarize(lines, "Delhi").deliveryFee, 50);
assert.equal(summarize(lines, "Agra").deliveryFee, 20);
assert.equal(summarize(lines, "Delhi", { agra: 20, other: 70 }).total, 270);
assert.equal(summarize(lines, "").deliveryFee, null);

// settings: a saved shop with the OLD text and no fee fields still shows the new numbers
const m = mergeSettings({ trustItems: [{ title: "Simple delivery", text: "Flat ₹40 delivery, ₹20 within Agra. Minimum order ₹99." }] });
assert.equal(m.deliveryFeeOther, 50);
assert.match(m.trustItems[0].text, /₹50 delivery, ₹20 within Agra/);
const m2 = mergeSettings({ deliveryFeeAgra: 30, deliveryFeeOther: 80 });
assert.match(m2.trustItems.find((t) => t.title === "Simple delivery").text, /₹80 delivery, ₹30 within Agra/);

// admin form
const f = settingsToForm(m2);
assert.equal(f.deliveryFeeAgra, "30"); assert.equal(f.deliveryFeeOther, "80");
let r = validateSettings({ ...f, deliveryFeeOther: "65" });
assert.equal(r.errors, undefined, JSON.stringify(r.errors));
assert.equal(r.data.deliveryFeeOther, 65); assert.equal(r.data.deliveryFeeAgra, 30);
assert.ok(validateSettings({ ...f, deliveryFeeOther: "abc" }).errors.deliveryFeeOther);
assert.ok(validateSettings({ ...f, deliveryFeeAgra: "-5" }).errors.deliveryFeeAgra);
assert.ok(validateSettings({ ...f, deliveryFeeAgra: "" }).errors.deliveryFeeAgra);
assert.equal(validateSettings({ ...f, deliveryFeeAgra: "0" }).data.deliveryFeeAgra, 0, "free delivery is allowed");
console.log("ok: delivery fees");
