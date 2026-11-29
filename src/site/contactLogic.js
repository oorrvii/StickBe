// Pure helpers for the feedback form.
/** Names accept letters and spaces only, as before. */
export const cleanName = (v) => String(v || "").replace(/[^a-zA-Z\s]/g, "");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Returns { errors, ok }. Same three required fields as before, plus a gentle email check. */
export function validateFeedback({ name, contact, message }) {
  const errors = {};
  if (!String(name || "").trim()) errors.name = "Tell us your name.";
  if (!String(contact || "").trim()) errors.contact = "Add your email so we can reply.";
  else if (!EMAIL_RE.test(String(contact).trim())) errors.contact = "That email doesn't look right.";
  if (!String(message || "").trim()) errors.message = "Write a few words for us.";
  return { errors, ok: Object.keys(errors).length === 0 };
}
