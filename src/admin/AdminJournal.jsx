import { useCallback, useState } from "react";
import { Alert, Badge, Button, Card, Input, Skeleton } from "../ui/index.js";
import { useCatalogService } from "./ServiceContext.jsx";
import { useAsync } from "./useAsync.js";
import ImageSelect from "./ImageSelect.jsx";
import gallery from "./galleryMedia.json";
import { BUILTIN_ENTRIES, emptyEntry, entryToForm, formatEntryDate, normalizeEntry, sortEntries, validateEntry } from "../site/journalLogic.js";

const newId = () => `j-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
const IMAGES_ONLY = gallery.filter((f) => !/\.(mp4|webm|mov|m4v)$/i.test(f));

function EntryForm({ initial, isNew, service, onSaved, onCancel, id }) {
  const [f, setF] = useState(initial);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  const save = async () => {
    const { errors: errs, data } = validateEntry(f);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    setProblem("");
    try {
      await service.saveJournalEntry(id, data);
      onSaved(isNew ? "Added to the Journal." : "Journal entry saved.");
    } catch (e) {
      console.error(e);
      setProblem("That didn't save. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card padded className="sb-adminsec">
      <h2>{isNew ? "New Journal entry" : "Edit Journal entry"}</h2>
      {problem && <Alert tone="error">{problem}</Alert>}
      <fieldset className="sb-radiorow">
        <legend className="sb-field__label">Type</legend>
        {["photo", "video"].map((k) => (
          <label key={k} className="sb-check"><input type="radio" name="kind" checked={f.kind === k} onChange={() => setF((x) => ({ ...x, kind: k }))} /><span>{k === "photo" ? "Photo" : "Video"}</span></label>
        ))}
      </fieldset>
      <ImageSelect label={f.kind === "video" ? "Video file" : "Photo file"} noun={f.kind === "video" ? "video" : "photo"} value={f.src} onChange={(v) => setF((x) => ({ ...x, src: v }))}
        options={f.kind === "video" ? gallery.filter((p) => !IMAGES_ONLY.includes(p)) : IMAGES_ONLY} prefix="/gallery/" placeholder="/gallery/my-photo.jpg" error={errors.src}
        hint="Upload files into the public/gallery folder of your project and deploy; they then appear in this list." />
      {f.kind === "video" && (
        <ImageSelect label="Video cover (optional)" value={f.poster} onChange={(v) => setF((x) => ({ ...x, poster: v }))} options={IMAGES_ONLY} prefix="/gallery/" placeholder="/gallery/cover.jpg" hint="The still picture shown before the video plays." />
      )}
      <Input label="Caption" value={f.caption} onChange={set("caption")} error={errors.caption} maxLength={140} hint="A short line, like “Our first pop-up!”" />
      <Input label="Date (optional)" type="date" value={f.date} onChange={set("date")} error={errors.date} hint="Leave empty if you don't want a date shown." />
      <Input label="Sort order" inputMode="numeric" value={f.order} onChange={set("order")} error={errors.order} hint="Lower numbers appear first. Equal numbers show the newest date first." />
      <label className="sb-check"><input type="checkbox" checked={f.published} onChange={set("published")} /><span>Show on the website<small className="sb-check__sub">Untick to hide it without losing it.</small></span></label>
      <div className="sb-adminsec__row">
        <Button loading={busy} onClick={save}>{isNew ? "Add to Journal" : "Save changes"}</Button>
        <Button variant="ghost" onClick={onCancel}>Cancel</Button>
      </div>
    </Card>
  );
}

export default function AdminJournal() {
  const service = useCatalogService();
  const load = useCallback(async () => {
    const remote = await service.listJournal();
    return sortEntries(remote.map((r) => normalizeEntry(r, r.id)).filter(Boolean));
  }, [service]);
  const { data, loading, error, retry, setData } = useAsync(load);
  const [editing, setEditing] = useState(null); // { id, entry|null }
  const [notice, setNotice] = useState("");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);

  const reload = async (msg) => {
    setNotice(msg);
    setEditing(null);
    const remote = await service.listJournal();
    setData(sortEntries(remote.map((r) => normalizeEntry(r, r.id)).filter(Boolean)));
  };
  const toggle = async (e) => {
    setProblem("");
    try {
      const { published: _p, ...rest } = e;
      await service.saveJournalEntry(e.id, { ...rest, published: !e.published });
      await reload(e.published ? "Hidden from the website." : "Now showing on the website.");
    } catch (err) {
      console.error(err);
      setProblem("That didn't save. Try again.");
    }
  };
  const importBuiltin = async () => {
    setBusy(true);
    setProblem("");
    try {
      for (const b of BUILTIN_ENTRIES) {
        const { id: _i, ...rest } = b;
        await service.saveJournalEntry(b.id.replace("builtin", "first"), rest);
      }
      await reload("Your 5 existing moments are now editable here.");
    } catch (err) {
      console.error(err);
      setProblem("That didn't save. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <header className="sb-account__head">
        <div>
          <p className="sb-eyebrow">Journal</p>
          <h1>Journal</h1>
          <p className="sb-account__lead">The photos and videos on the Journal section of your home page.</p>
        </div>
        {!editing && <Button onClick={() => { setNotice(""); setEditing({ id: newId(), entry: null }); }}>New entry</Button>}
      </header>
      {notice && <Alert tone="success">{notice}</Alert>}
      {problem && <Alert tone="error">{problem}</Alert>}
      {error ? <Alert tone="error">We couldn't load the Journal. <Button size="sm" variant="secondary" onClick={retry}>Try again</Button></Alert>
        : loading ? <Skeleton height={200} style={{ display: "block" }} />
        : editing ? (
          <EntryForm key={editing.id} id={editing.id} service={service} isNew={!editing.entry} initial={editing.entry ? entryToForm(editing.entry) : emptyEntry()} onSaved={reload} onCancel={() => setEditing(null)} />
        ) : data.length === 0 ? (
          <Card padded className="sb-adminsec">
            <h2>Your website is showing the original 5 moments</h2>
            <p>They're built into the site, so they can't be edited yet. Bring them in here to change captions, add dates, reorder or hide them, and then add more.</p>
            <div className="sb-adminsec__row"><Button loading={busy} onClick={importBuiltin}>Make these 5 editable</Button></div>
          </Card>
        ) : (
          <div className="sb-orders">
            {data.map((e) => (
              <div key={e.id} className="sb-prodrow">
                <div className="sb-prodrow__img">{e.kind === "video" ? (e.poster ? <img src={e.poster} alt="" /> : <span>Video</span>) : <img src={e.src} alt="" />}</div>
                <div className="sb-prodrow__main">
                  <p className="sb-order__num">{e.caption || "No caption"} <Badge tone={e.published ? "success" : "ink"}>{e.published ? "Showing" : "Hidden"}</Badge></p>
                  <p className="sb-order__date">{e.kind === "video" ? "Video" : "Photo"} · {formatEntryDate(e.date) || "No date"} · order {e.order}</p>
                </div>
                <div className="sb-prodrow__actions">
                  <Button size="sm" variant="secondary" onClick={() => { setNotice(""); setEditing({ id: e.id, entry: e }); }}>Edit</Button>
                  <Button size="sm" variant="ghost" onClick={() => toggle(e)}>{e.published ? "Hide" : "Show"}</Button>
                </div>
              </div>
            ))}
          </div>
        )}
    </>
  );
}
