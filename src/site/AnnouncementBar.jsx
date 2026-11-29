export default function AnnouncementBar({ text }) {
  if (!text) return null;
  return (
    <section className="sb2 sb-announce" aria-label="Announcement">
      <p>{text}</p>
    </section>
  );
}
