import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight, Instagram, Play, X } from "lucide-react";
import { collageLayout, formatEntryDate } from "./journalLogic.js";

const INSTAGRAM_URL = "https://www.instagram.com/stickbe.co/";

function Media({ entry, interactive }) {
  const ref = useRef(null);
  const [still] = useState(() => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  if (entry.kind === "video") {
    return (
      <>
        <video ref={ref} className="sb-journal__media" src={entry.src} poster={entry.poster || undefined} muted loop playsInline preload="metadata"
          autoPlay={!still && interactive} aria-hidden="true" tabIndex={-1} />
        <span className="sb-journal__play" aria-hidden="true"><Play size={16} fill="currentColor" /></span>
      </>
    );
  }
  return <img className="sb-journal__media" src={entry.src} alt="" loading="lazy" decoding="async" />;
}

function Lightbox({ entries, index, onClose, onMove }) {
  const e = entries[index];
  const closeRef = useRef(null);
  useEffect(() => {
    const prevFocus = document.activeElement;
    closeRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prevOverflow; prevFocus?.focus?.(); };
  }, []);
  useEffect(() => {
    const onKey = (ev) => {
      if (ev.key === "Escape") onClose();
      else if (ev.key === "ArrowLeft") onMove(-1);
      else if (ev.key === "ArrowRight") onMove(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, onMove]);
  const many = entries.length > 1;
  const date = formatEntryDate(e.date);
  return (
    <div className="sb-lightbox" role="dialog" aria-modal="true" aria-label={e.caption || "Journal photo"} onClick={onClose}>
      <button ref={closeRef} type="button" className="sb-lightbox__close" onClick={onClose} aria-label="Close"><X size={22} /></button>
      {many && <button type="button" className="sb-lightbox__nav sb-lightbox__nav--prev" onClick={(ev) => { ev.stopPropagation(); onMove(-1); }} aria-label="Previous"><ChevronLeft size={26} /></button>}
      <figure className="sb-lightbox__fig" onClick={(ev) => ev.stopPropagation()}>
        {e.kind === "video"
          ? <video key={e.id} className="sb-lightbox__media" src={e.src} poster={e.poster || undefined} controls autoPlay playsInline />
          : <img className="sb-lightbox__media" src={e.src} alt={e.caption || "StickBe Journal photo"} />}
        {(e.caption || date) && (
          <figcaption className="sb-lightbox__cap">
            {e.caption && <span className="sb-accent-cap">{e.caption}</span>}
            {date && <span className="sb-lightbox__date">{date}</span>}
          </figcaption>
        )}
      </figure>
      {many && <button type="button" className="sb-lightbox__nav sb-lightbox__nav--next" onClick={(ev) => { ev.stopPropagation(); onMove(1); }} aria-label="Next"><ChevronRight size={26} /></button>}
    </div>
  );
}

export default function Journal({ entries }) {
  const [open, setOpen] = useState(null);
  const layout = collageLayout(entries);
  const move = useCallback((d) => setOpen((i) => (i === null ? i : (i + d + entries.length) % entries.length)), [entries.length]);
  const close = useCallback(() => setOpen(null), []);

  return (
    <section id="gallery" className="sb-journal" aria-labelledby="sb-journal-title">
      <div className="sb-journal__head">
        <p className="sb-eyebrow">The journal</p>
        <h2 id="sb-journal-title">Pop-ups, packing days &amp; <span className="sb-accent">everything</span> in between.</h2>
        <p className="sb-journal__lead">A scrapbook of where StickBe has been, and the little moments behind every order.</p>
      </div>
      <ul className="sb-journal__grid">
        {entries.map((e, i) => {
          const l = layout[i];
          const date = formatEntryDate(e.date);
          return (
            <li key={e.id} className="sb-journal__item" data-shape={l.shape} data-i={i % 5} style={{ "--span": l.span, "--tilt": `${l.tilt}deg` }}>
              <button type="button" className="sb-journal__card" onClick={() => setOpen(i)} aria-label={`${e.kind === "video" ? "Play video" : "View photo"}${e.caption ? `: ${e.caption}` : ""}`}>
                <span className="sb-journal__tape" aria-hidden="true" />
                <span className="sb-journal__frame"><Media entry={e} interactive /></span>
                {(e.caption || date) && (
                  <span className="sb-journal__cap">
                    {e.caption && <span className="sb-journal__caption">{e.caption}</span>}
                    {date && <span className="sb-journal__date">{date}</span>}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      <a className="sb-journal__ig" href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">
        <Instagram size={18} aria-hidden="true" /> More behind-the-scenes on @stickbe.co <ArrowUpRight size={18} aria-hidden="true" />
      </a>
      {open !== null && <Lightbox entries={entries} index={open} onClose={close} onMove={move} />}
    </section>
  );
}
