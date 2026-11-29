import { useState } from "react";
import images from "./productImages.json";

const OTHER = "__other__";

/** Choose a photo from public/products, or type a path if it is not in the list yet. */
export default function ImageSelect({ label, value, onChange, error, hint, options = images, prefix = "/products/", placeholder = "/products/my-photo.jpg", noun = "photo" }) {
  const known = options.includes(value);
  const [custom, setCustom] = useState(!!value && !known);
  const id = `img-${label.replace(/\W+/g, "-").toLowerCase()}`;
  return (
    <div className="sb-imgsel">
      <label className="sb-field__label" htmlFor={id}>{label}</label>
      <div className="sb-imgsel__row">
        <div className="sb-imgsel__thumb" aria-hidden="true">{value ? (/\.(mp4|webm|mov|m4v)$/i.test(value) ? <span>Video</span> : <img src={value} alt="" />) : <span>No {noun}</span>}</div>
        <div className="sb-imgsel__controls">
          <select id={id} className="sb-input" value={custom ? OTHER : value || ""} aria-invalid={!!error}
            onChange={(e) => {
              if (e.target.value === OTHER) { setCustom(true); return; }
              setCustom(false);
              onChange(e.target.value);
            }}>
            <option value="">Choose a {noun}…</option>
            {options.map((f) => <option key={f} value={f}>{f.replace(prefix, "")}</option>)}
            <option value={OTHER}>Other path…</option>
          </select>
          {custom && <input className="sb-input" placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} aria-label={`${label} path`} />}
        </div>
      </div>
      {hint && !error && <p className="sb-field__hint">{hint}</p>}
      {error && <p className="sb-field__error">{error}</p>}
    </div>
  );
}
