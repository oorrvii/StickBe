import { useState } from "react";
import { Instagram, Mail, MessageCircle, Phone, Send } from "lucide-react";
import { cleanName, validateFeedback } from "./contactLogic.js";

/** The "get in touch" section. `onSend({ name, contact, message })` must resolve on success and throw on failure. */
export default function ContactSection({ settings, onSend }) {
  const [f, setF] = useState({ name: "", contact: "", message: "" });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("idle"); // idle | sending | sent | error

  const set = (k) => (e) => {
    const v = k === "name" ? cleanName(e.target.value) : e.target.value;
    setF((x) => ({ ...x, [k]: v }));
    if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (status === "sending") return;
    const { errors: errs, ok } = validateFeedback(f);
    setErrors(errs);
    if (!ok) return;
    setStatus("sending");
    try {
      await onSend({ name: f.name, contact: f.contact, message: f.message });
      setStatus("sent");
      setF({ name: "", contact: "", message: "" });
    } catch {
      setStatus("error");
    }
  };

  const handle = settings.instagramHandle;
  return (
    <section id="feedback" className="sb-contact" aria-labelledby="sb-contact-title">
      <div className="sb-contact__panel">
        <span className="sb-contact__blob sb-contact__blob--a" aria-hidden="true" />
        <span className="sb-contact__blob sb-contact__blob--b" aria-hidden="true" />
        <span className="sb-contact__star" aria-hidden="true" />
        <div className="sb-contact__intro">
          <p className="sb-eyebrow">Say hello</p>
          <h2 id="sb-contact-title">Got a <span className="sb-accent">question</span>, a big order or just some love?</h2>
          <p className="sb-contact__lead">Tell us what you're thinking: feedback, custom or bulk orders, or something that went wrong. A real person reads every message.</p>
          <ul className="sb-contact__links">
            <li><a href={settings.instagramUrl} target="_blank" rel="noopener noreferrer"><Instagram size={18} aria-hidden="true" /> @{handle}</a></li>
            <li><a href={`mailto:${settings.contactEmail}`}><Mail size={18} aria-hidden="true" /> {settings.contactEmail}</a></li>
            {settings.whatsapp && <li><a href={`https://wa.me/91${settings.whatsapp}`} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} aria-hidden="true" /> WhatsApp us</a></li>}
            {settings.phone && <li><a href={`tel:+91${settings.phone}`}><Phone size={18} aria-hidden="true" /> {settings.phone}</a></li>}
          </ul>
        </div>

        <div className="sb-contact__card">
          <span className="sb-contact__tape" aria-hidden="true" />
          {status === "sent" ? (
            <div className="sb-contact__done" role="status">
              <span className="sb-contact__done-icon" aria-hidden="true"><Send size={22} /></span>
              <h3>Thanks for reaching out!</h3>
              <p>We'll get back to you soon.</p>
              <button type="button" className="sb-btn sb-btn--secondary" onClick={() => setStatus("idle")}>Send another message</button>
            </div>
          ) : (
            <form onSubmit={submit} noValidate>
              <div className="sb-contact__field">
                <label htmlFor="sb-fb-name">Your name</label>
                <input id="sb-fb-name" className="sb-input" autoComplete="name" value={f.name} onChange={set("name")} aria-invalid={!!errors.name} aria-describedby={errors.name ? "sb-fb-name-e" : undefined} />
                {errors.name && <p id="sb-fb-name-e" className="sb-contact__err">{errors.name}</p>}
              </div>
              <div className="sb-contact__field">
                <label htmlFor="sb-fb-email">Email</label>
                <input id="sb-fb-email" className="sb-input" type="email" autoComplete="email" value={f.contact} onChange={set("contact")} aria-invalid={!!errors.contact} aria-describedby={errors.contact ? "sb-fb-email-e" : undefined} />
                {errors.contact && <p id="sb-fb-email-e" className="sb-contact__err">{errors.contact}</p>}
              </div>
              <div className="sb-contact__field">
                <label htmlFor="sb-fb-msg">Your feedback or question</label>
                <textarea id="sb-fb-msg" className="sb-input" rows={5} value={f.message} onChange={set("message")} aria-invalid={!!errors.message} aria-describedby={errors.message ? "sb-fb-msg-e" : undefined} />
                {errors.message && <p id="sb-fb-msg-e" className="sb-contact__err">{errors.message}</p>}
              </div>
              {status === "error" && <p className="sb-contact__err sb-contact__err--box" role="alert">Couldn't send. Please try again in a moment.</p>}
              <button type="submit" className="sb-btn sb-btn--primary sb-btn--lg sb-contact__send" disabled={status === "sending"}>
                <Send size={16} aria-hidden="true" /> {status === "sending" ? "Sending..." : "Send message"}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
