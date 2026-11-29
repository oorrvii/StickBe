import assert from "node:assert/strict";
import { cleanName, validateFeedback } from "../src/site/contactLogic.js";
assert.equal(cleanName("Asha 123 V.erma!"), "Asha  Verma");
assert.equal(validateFeedback({ name: "A", contact: "a@b.co", message: "hi" }).ok, true);
let r = validateFeedback({ name: " ", contact: "", message: "" });
assert.deepEqual(Object.keys(r.errors).sort(), ["contact", "message", "name"]);
assert.ok(validateFeedback({ name: "A", contact: "not-an-email", message: "x" }).errors.contact);
assert.ok(validateFeedback({ name: "A", contact: "a@b", message: "x" }).errors.contact);
console.log("contact-logic ok");
