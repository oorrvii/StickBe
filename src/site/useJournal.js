import { useEffect, useState } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "../firebase";
import { BUILTIN_ENTRIES, visibleEntries } from "./journalLogic.js";

/** Published Journal entries from Firestore. Shows the original five while loading, when there are none, or if loading fails. */
export function useJournal() {
  const [entries, setEntries] = useState(BUILTIN_ENTRIES);
  useEffect(() => {
    let cancelled = false;
    getDocs(query(collection(db, "journal"), where("published", "==", true)))
      .then((snap) => {
        if (!cancelled) setEntries(visibleEntries(snap.docs.map((d) => ({ ...d.data(), id: d.id }))));
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);
  return entries;
}
