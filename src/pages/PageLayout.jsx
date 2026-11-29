import { useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { SiteHeader, AnnouncementBar, SaleStrip, SiteFooter, SideMenu, useSiteSettings, useSalePercent } from "../site/index.js";
import { AccountIcon } from "../CustomerAuth.jsx";
import { useAccount } from "../app/AccountContext.jsx";
import { useCatalog } from "../shop/CatalogContext.jsx";
import "./pages.css";

export default function PageLayout({ logoSrc }) {
  const { cart, wishlist, user } = useAccount();
  const { categories } = useCatalog();
  const settings = useSiteSettings();
  const salePercent = useSalePercent(settings);
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  const goTo = (id) => {
    navigate(`/#${id}`);
  };
  const cartCount = cart.reduce((n, i) => n + i.qty, 0);

  return (
    <div className="sb2 sb-pagewrap">
      <AnnouncementBar text={settings.announcement} />
      <SaleStrip sale={settings.sale} percent={salePercent} onShop={() => goTo("shop")} />
      <SiteHeader
        logoSrc={logoSrc}
        accountSlot={<AccountIcon user={user} onOpenAuth={() => navigate("/sign-in")} onOpenAccount={() => navigate("/account")} />}
        wishlistCount={wishlist.length}
        cartCount={cartCount}
        onOpenMenu={() => setMenuOpen(true)}
        onOpenWishlist={() => navigate("/wishlist")}
        onOpenCart={() => navigate("/cart")}
        onGoTo={goTo}
      />
      <SideMenu
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        logoSrc={logoSrc}
        categories={categories}
        settings={settings}
        user={user}
        cartCount={cartCount}
        wishlistCount={wishlist.length}
        onGoTo={goTo}
        onSelectCategory={(id) => navigate(`/?category=${id}#shop`)}
        onNavigate={navigate}
      />
      <main id="main-content" tabIndex={-1} className="sb-pagemain">
        <Outlet />
      </main>
      <SiteFooter
        logoSrc={logoSrc}
        settings={settings}
        categories={categories}
        onSelectCategory={(id) => navigate(`/?category=${id}#shop`)}
        onGoTo={goTo}
      />
    </div>
  );
}
