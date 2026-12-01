import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Alert, Badge, Button, Card, EmptyState, Input, Select, Skeleton } from "../ui/index.js";
import { CATEGORY_META } from "../categoryMeta.js";
import { mergeCategories } from "../shop/categoryLogic.js";
import { useCatalogService } from "./ServiceContext.jsx";
import { useAsync } from "./useAsync.js";
import { STATUSES, duplicateSlug, statusOfProduct, stockLabel } from "./productForm.js";
import { BULK_MODES, planBulk } from "./bulkPrice.js";

const KEEP = "sb-admin-products-view";
// The list remembers its filters and where you were, so Back from an edit lands you where you left.
function readKept() {
  try { return JSON.parse(sessionStorage.getItem(KEEP)) || {}; } catch { return {}; }
}
function keep(patch) {
  try { sessionStorage.setItem(KEEP, JSON.stringify({ ...readKept(), ...patch })); } catch { /* private mode: no memory, still works */ }
}

const STATUS_TONE = { published: "success", draft: "lavender", archived: "ink" };

export default function AdminProducts() {
  const service = useCatalogService();
  const navigate = useNavigate();
  const load = useCallback(async () => {
    const [products, remote] = await Promise.all([service.listProducts(), service.listCategories().catch(() => [])]);
    return { products, categories: mergeCategories(CATEGORY_META, remote) };
  }, [service]);
  const { data, loading, error, retry, setData } = useAsync(load);
  const [kept] = useState(readKept);
  const [search, setSearchRaw] = useState(kept.search || "");
  const [status, setStatusRaw] = useState(kept.status || "all");
  const [category, setCategoryRaw] = useState(kept.category || "all");
  const setSearch = (v) => { setSearchRaw(v); keep({ search: v, scroll: 0 }); };
  const setStatus = (v) => { setStatusRaw(v); keep({ status: v, scroll: 0 }); };
  const setCategory = (v) => { setCategoryRaw(v); keep({ category: v, scroll: 0 }); };
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkMode, setBulkMode] = useState("percent-up");
  const [bulkValue, setBulkValue] = useState("");
  const [bulkConfirm, setBulkConfirm] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);
  const restored = useRef(false);
  const [notice, setNotice] = useState("");
  const [problem, setProblem] = useState("");
  const [busySlug, setBusySlug] = useState("");

  const labelOf = (id) => data?.categories.find((c) => c.id === id)?.label || id || "No category";

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data?.products || [])
      .filter((p) => (status === "all" || statusOfProduct(p) === status) && (category === "all" || p.category === category))
      .filter((p) => !q || [p.name, p.slug].some((v) => String(v || "").toLowerCase().includes(q)))
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || String(a.name).localeCompare(String(b.name)));
  }, [data, search, status, category]);

  // Put the page back where it was once the list has loaded.
  useEffect(() => {
    if (loading || !data || restored.current) return;
    restored.current = true;
    if (kept.scroll > 0) requestAnimationFrame(() => window.scrollTo(0, kept.scroll));
  }, [loading, data, kept.scroll]);

  const plan = useMemo(() => (bulkOpen && bulkValue.trim() ? planBulk(shown, { mode: bulkMode, value: bulkValue }) : null), [bulkOpen, bulkMode, bulkValue, shown]);

  const applyBulk = async () => {
    if (!plan?.changes?.length) return;
    setBulkBusy(true);
    setProblem("");
    try {
      await service.bulkUpdatePrices(plan.changes);
      setNotice(`Changed the price of ${plan.changes.length} product${plan.changes.length === 1 ? "" : "s"}.`);
      setData({ ...data, products: await service.listProducts() });
      setBulkConfirm(false);
      setBulkValue("");
    } catch (e) {
      console.error(e);
      setProblem("That didn't save. Nothing may have changed, so check the list and try again.");
    } finally {
      setBulkBusy(false);
    }
  };
  const scopeText = category === "all" && status === "all" && !search.trim() ? `all ${shown.length} products` : `the ${shown.length} product${shown.length === 1 ? "" : "s"} shown below`;

  const act = async (p, fn, done) => {
    setBusySlug(p.slug);
    setProblem("");
    try {
      await fn();
      setNotice(done);
      setData({ ...data, products: await service.listProducts() });
    } catch (e) {
      console.error(e);
      setProblem("That didn't save. Check your connection and try again.");
    } finally {
      setBusySlug("");
    }
  };

  const duplicate = (p) => act(p, async () => {
    const taken = data.products.map((x) => x.slug);
    const slug = duplicateSlug(p.slug, taken);
    const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = p;
    await service.saveProduct({ ...rest, slug, name: `${p.name} (copy)`, status: "draft" }, { isNew: true });
  }, `Duplicated as a draft: ${p.name} (copy).`);

  return (
    <>
      <header className="sb-account__head">
        <div>
          <p className="sb-eyebrow">Products</p>
          <h1>Products</h1>
          <p className="sb-account__lead">Add, edit, publish and archive everything you sell.</p>
        </div>
        <Button onClick={() => navigate("/admin/products/new")}>New product</Button>
      </header>

      <div className="sb-admin__filters sb-admin__filters--3">
        <Input label="Search" placeholder="Name or slug" value={search} onChange={(e) => setSearch(e.target.value)} />
        <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="all">All</option>
          {STATUSES.map((s) => <option key={s.id} value={s.id}>{s.id[0].toUpperCase() + s.id.slice(1)}</option>)}
        </Select>
        <Select label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="all">All categories</option>
          {(data?.categories || []).map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </Select>
      </div>

      {!loading && !error && data?.products.length > 0 && (
        <Card padded className="sb-adminsec sb-bulk">
          <div className="sb-adminsec__row">
            <div className="sb-adminsec__grow">
              <h2>Change prices in bulk</h2>
              <p className="sb-account__lead">Pick a category above (for example Stickers), then change all its prices in one go.</p>
            </div>
            <Button variant="secondary" size="sm" aria-expanded={bulkOpen} onClick={() => { setBulkOpen((o) => !o); setBulkConfirm(false); }}>{bulkOpen ? "Close" : "Change prices"}</Button>
          </div>
          {bulkOpen && (
            <>
              <div className="sb-formgrid sb-formgrid--2">
                <Select label="How" value={bulkMode} onChange={(e) => { setBulkMode(e.target.value); setBulkConfirm(false); }}>
                  {BULK_MODES.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
                </Select>
                <Input label={BULK_MODES.find((m) => m.id === bulkMode).unit === "%" ? "Percent" : "Amount (₹)"} inputMode="numeric" value={bulkValue} onChange={(e) => { setBulkValue(e.target.value); setBulkConfirm(false); }} />
              </div>
              <p className="sb-account__lead">This will change {scopeText}. You'll see exactly what changes before anything is saved.</p>
              {plan?.error && <Alert tone="warning">{plan.error}</Alert>}
              {plan && !plan.error && (
                <div className="sb-bulk__preview">
                  <p><strong>{plan.changes.length}</strong> price{plan.changes.length === 1 ? "" : "s"} will change{plan.skipped.length ? `, ${plan.skipped.length} left as they are` : ""}.</p>
                  <ul>
                    {plan.changes.slice(0, 6).map((r) => <li key={r.slug}>{r.name}: ₹{r.before} → <strong>₹{r.after}</strong></li>)}
                    {plan.changes.length > 6 && <li>…and {plan.changes.length - 6} more</li>}
                    {plan.skipped.slice(0, 3).map((r) => <li key={r.slug} className="sb-bulk__skip">{r.name}: {r.skipped}</li>)}
                  </ul>
                  {plan.changes.length > 0 && !bulkConfirm && <Button onClick={() => setBulkConfirm(true)}>Review and apply</Button>}
                  {bulkConfirm && (
                    <Alert tone="warning">
                      Change {plan.changes.length} price{plan.changes.length === 1 ? "" : "s"} on the shop now? Orders already placed are not affected.
                      <div className="sb-adminsec__row">
                        <Button loading={bulkBusy} onClick={applyBulk}>Yes, change them</Button>
                        <Button variant="ghost" disabled={bulkBusy} onClick={() => setBulkConfirm(false)}>Cancel</Button>
                      </div>
                    </Alert>
                  )}
                </div>
              )}
            </>
          )}
        </Card>
      )}

      {notice && <Alert tone="success">{notice}</Alert>}
      {problem && <Alert tone="error">{problem}</Alert>}
      {error ? (
        <Alert tone="error">We couldn't load products. <Button size="sm" variant="secondary" onClick={retry}>Try again</Button></Alert>
      ) : loading ? (
        <div className="sb-orders" aria-busy="true">{[0, 1, 2].map((i) => <Skeleton key={i} height={96} style={{ display: "block" }} />)}</div>
      ) : shown.length === 0 ? (
        <Card><EmptyState title={data.products.length ? "No products match" : "No products yet"} action={!data.products.length && <Link className="sb-btn sb-btn--primary sb-btn--sm" to="/admin/products/new">New product</Link>}>
          {data.products.length ? "Try another search or filter." : "Add your first product."}
        </EmptyState></Card>
      ) : (
        <div className="sb-orders">
          {shown.map((p) => {
            const st = statusOfProduct(p);
            const stock = stockLabel(p);
            const cover = p.image || (Array.isArray(p.images) && p.images[0]) || "";
            const busy = busySlug === p.slug;
            return (
              <div key={p.slug} className="sb-prodrow">
                <div className="sb-prodrow__img">{cover ? <img src={cover} alt="" /> : <span>No photo</span>}</div>
                <div className="sb-prodrow__main">
                  <p className="sb-order__num">{p.name} <Badge tone={STATUS_TONE[st]}>{st}</Badge></p>
                  <p className="sb-order__date">{labelOf(p.category)} · {Array.isArray(p.variants) && p.variants.length ? `from ₹${p.price}` : `₹${p.price}`}</p>
                  <Badge tone={stock.tone}>{stock.text}</Badge>
                </div>
                <div className="sb-prodrow__actions">
                  <Link className="sb-btn sb-btn--secondary sb-btn--sm" to={`/admin/products/${encodeURIComponent(p.slug)}`} onClick={() => keep({ scroll: window.scrollY })}>Edit</Link>
                  {st === "published"
                    ? <Button size="sm" variant="ghost" disabled={busy} onClick={() => act(p, () => service.setProductStatus(p.slug, "draft"), `${p.name} is now a draft.`)}>Unpublish</Button>
                    : <Button size="sm" variant="ghost" disabled={busy} onClick={() => act(p, () => service.setProductStatus(p.slug, "published"), `${p.name} is published.`)}>{st === "archived" ? "Restore and publish" : "Publish"}</Button>}
                  <Button size="sm" variant="ghost" disabled={busy} onClick={() => duplicate(p)}>Duplicate</Button>
                  {st !== "archived" && <Button size="sm" variant="ghost" disabled={busy} onClick={() => act(p, () => service.setProductStatus(p.slug, "archived"), `${p.name} is archived. Past orders are not affected.`)}>Archive</Button>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
