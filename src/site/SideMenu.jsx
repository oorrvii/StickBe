import { useEffect, useRef } from "react";
import { ArrowUpRight, Heart, Instagram, Mail, MessageCircle, Phone, ShoppingCart, User, X } from "lucide-react";

/** The slide-in menu opened by the hamburger button. */
export default function SideMenu({ open, onClose, logoSrc, categories, settings, user, cartCount, wishlistCount, onGoTo, onSelectCategory, onNavigate }) {
  const closeRef = useRef(null);
  const panelRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const prevFocus = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = setTimeout(() => closeRef.current?.focus(), 30);
    const onKey = (e) => {
      if (e.key === "Escape") { onClose(); return; }
      if (e.key !== "Tab" || !panelRef.current) return;
      const els = panelRef.current.querySelectorAll("button, a[href]");
      if (!els.length) return;
      const first = els[0];
      const last = els[els.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      prevFocus?.focus?.();
    };
  }, [open, onClose]);

  const go = (fn) => () => { onClose(); fn(); };
  const shown = categories.filter((c) => c.items.length > 0);

  return (
    <div className={`sb2 sb-drawer${open ? " is-open" : ""}`} aria-hidden={!open} inert={!open}>
      <div className="sb-drawer__scrim" onClick={onClose} />
      <aside ref={panelRef} className="sb-drawer__panel" role="dialog" aria-modal="true" aria-label="Menu">
        <div className="sb-drawer__top">
          <span className="sb-drawer__brand">
            {logoSrc && <img src={logoSrc} alt="" width="36" height="36" />}
            StickBe
          </span>
          <button ref={closeRef} type="button" className="sb-drawer__close" onClick={onClose} aria-label="Close menu"><X size={20} /></button>
        </div>

        <nav className="sb-drawer__nav" aria-label="Menu">
          <p className="sb-drawer__label">Shop</p>
          <button type="button" className="sb-drawer__link sb-drawer__link--big" onClick={go(() => onGoTo("shop"))}>All products <ArrowUpRight size={18} aria-hidden="true" /></button>
          <ul className="sb-drawer__cats">
            {shown.map((c) => (
              <li key={c.id}>
                <button type="button" className="sb-drawer__cat" onClick={go(() => onSelectCategory(c.id))}>
                  {c.label}<span>{c.items.length}</span>
                </button>
              </li>
            ))}
          </ul>

          <p className="sb-drawer__label">Explore</p>
          <button type="button" className="sb-drawer__link" onClick={go(() => onGoTo("story"))}>Our story</button>
          <button type="button" className="sb-drawer__link" onClick={go(() => onGoTo("gallery"))}>Journal</button>
          <button type="button" className="sb-drawer__link" onClick={go(() => onGoTo("feedback"))}>Contact</button>

          <p className="sb-drawer__label">Your things</p>
          <button type="button" className="sb-drawer__link" onClick={go(() => onNavigate(user ? "/account" : "/sign-in"))}>
            <span className="sb-drawer__ico"><User size={18} aria-hidden="true" /> {user ? "My account" : "Sign in"}</span>
          </button>
          <button type="button" className="sb-drawer__link" onClick={go(() => onNavigate("/wishlist"))}>
            <span className="sb-drawer__ico"><Heart size={18} aria-hidden="true" /> Wishlist</span>
            {wishlistCount > 0 && <span className="sb-drawer__count">{wishlistCount}</span>}
          </button>
          <button type="button" className="sb-drawer__link" onClick={go(() => onNavigate("/cart"))}>
            <span className="sb-drawer__ico"><ShoppingCart size={18} aria-hidden="true" /> Cart</span>
            {cartCount > 0 && <span className="sb-drawer__count">{cartCount}</span>}
          </button>
        </nav>

        <div className="sb-drawer__foot">
          <a href={settings.instagramUrl} target="_blank" rel="noopener noreferrer"><Instagram size={17} aria-hidden="true" /> @{settings.instagramHandle}</a>
          <a href={`mailto:${settings.contactEmail}`}><Mail size={17} aria-hidden="true" /> {settings.contactEmail}</a>
          {settings.whatsapp && <a href={`https://wa.me/91${settings.whatsapp}`} target="_blank" rel="noopener noreferrer"><MessageCircle size={17} aria-hidden="true" /> WhatsApp</a>}
          {settings.phone && <a href={`tel:+91${settings.phone}`}><Phone size={17} aria-hidden="true" /> {settings.phone}</a>}
        </div>
      </aside>
    </div>
  );
}
