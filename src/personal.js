import { useEffect, useMemo, useState } from "react";
import { wordKey, unique } from "./model.js";
import { loadWords, putWords, deleteWord } from "./wordStore.js";
import { vocabulary } from "./catalog.js";

const core = vocabulary();
const seeded = new Set(core.map(wordKey));
const empty = [];

function relink(profile, previous, replacement) {
  if (!previous) return profile;
  const from = wordKey(previous),
    to = replacement && wordKey(replacement);
  if (from === to || seeded.has(from)) return profile;
  const learned = { ...profile.learned };
  if (to && learned[from] && !learned[to]) learned[to] = learned[from];
  delete learned[from];
  const fav = profile.fav.filter((k) => k !== from);
  if (to && profile.fav.includes(from) && !fav.includes(to)) fav.push(to);
  return { ...profile, learned, fav };
}

export function usePersonal(profileId, setDb) {
  const [snapshot, store] = useState(null);
  const active = snapshot?.id === profileId;
  const personal = (active && snapshot.items) || empty;
  const words = useMemo(
    () => (personal.length ? unique([...personal, ...core]) : core),
    [personal],
  );
  useEffect(() => {
    let cancelled = false;
    loadWords(profileId)
      .then((items) => {
        if (!cancelled) store({ id: profileId, items });
      })
      .catch(() => {
        if (!cancelled) store({ id: profileId, failed: true });
      });
    return () => {
      cancelled = true;
    };
  }, [profileId]);
  async function save(rows, previous) {
    if (rows.length) await putWords(profileId, rows, previous);
    else if (previous) await deleteWord(profileId, previous);
    if (previous)
      setDb((d) => ({
        ...d,
        people: d.people.map((p) =>
          p.id === profileId ? relink(p, previous, rows[0]) : p,
        ),
      }));
    store((last) => {
      if (!last || last.id !== profileId) return last;
      const oldKey = previous && wordKey(previous);
      return {
        id: profileId,
        items: unique([
          ...rows.slice().reverse(),
          ...(last.items || []).filter((w) => wordKey(w) !== oldKey),
        ]),
      };
    });
  }
  return {
    personal,
    words,
    save,
    ready: active,
    failed: active && snapshot.failed,
  };
}

export function personalFor(personal, age, level) {
  return personal.filter(
    (w) =>
      (age < 0 || w.age === -1 || w.age === age) &&
      (level < 0 || w.level === level),
  );
}
