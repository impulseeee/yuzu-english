import React, {
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
} from "react";
import { createRoot } from "react-dom/client";
import "./base.css";
import { courses } from "./content";
import {
  storageKey,
  readState,
  wordKey,
  unique,
  record,
  reviewItems,
  updateTime,
  dayKey,
  shuffle,
} from "./model";
import Home, { Header } from "./Home";
import { CourseList, Library, Modal } from "./Panels";
import Lesson from "./Lesson";
import Games from "./Games";
import Practice from "./Practice";
import Reading from "./Reading";
import "./pages.css";

const words = unique(courses.flatMap((l) => l.words));
const audioRef = { current: null };
function tone(type) {
  try {
    const ctx = (audioRef.current ??= new AudioContext());
    if (ctx.state === "suspended") ctx.resume();
    const notes =
      type === "win"
        ? [523, 659, 784, 1047]
        : type === "correct"
          ? [659, 880]
          : [349, 294];
    notes.forEach((hz, i) => {
      const t = ctx.currentTime + i * 0.105,
        o = ctx.createOscillator(),
        g = ctx.createGain();
      o.frequency.value = hz;
      o.type = "sine";
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.09, t + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.27);
    });
  } catch {}
}
const sessions = [
  "lesson",
  "cards",
  "review",
  "listen",
  "speak",
  "reading",
  "games",
];
function App() {
  const [db, setDb] = useState(readState);
  const [route, routeTo] = useState({ page: "home" }),
    [modal, open] = useState(""),
    [msg, toast] = useState(""),
    [noSave, warn] = useState(false),
    [prompt, installPrompt] = useState(null);
  const [today, setToday] = useState(dayKey);
  const { page, lessonId, custom } = route;
  const timer = useRef(),
    voice = useRef(),
    lastActivity = useRef(Date.now());
  const p = db.people.find((item) => item.id === db.current);
  const patch = useCallback(
    (changes) =>
      setDb((state) => ({
        ...state,
        people: state.people.map((item) =>
          item.id === state.current
            ? typeof changes === "function"
              ? changes(item)
              : { ...item, ...changes }
            : item,
        ),
      })),
    [],
  );
  function notice(text) {
    toast(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => toast(""), 3000);
  }
  function go(page, details = {}) {
    window.speechSynthesis?.cancel();
    open("");
    toast("");
    routeTo({ page, ...details, nonce: Date.now() });
    if (page !== "home" && !history.state?.learning)
      history.pushState({ learning: true }, "");
    lastActivity.current = Date.now();
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    const pop = () => {
      window.speechSynthesis?.cancel();
      open("");
      routeTo({ page: "home" });
      window.scrollTo(0, 0);
    };
    const install = (e) => {
      e.preventDefault();
      installPrompt(e);
    };
    const interact = () => (lastActivity.current = Date.now());
    const stop = () => {
      if (document.hidden) window.speechSynthesis?.cancel();
      else interact();
    };
    const update = () => setToday(dayKey());
    const id = setInterval(update, 20000);
    window.speechSynthesis?.getVoices();
    window.addEventListener("popstate", pop);
    window.addEventListener("beforeinstallprompt", install);
    document.addEventListener("visibilitychange", stop);
    for (const s of ["pointerdown", "keydown", "scroll"])
      document.addEventListener(s, interact);
    return () => {
      clearInterval(id);
      window.removeEventListener("popstate", pop);
      window.removeEventListener("beforeinstallprompt", install);
      document.removeEventListener("visibilitychange", stop);
      for (const s of ["pointerdown", "keydown", "scroll"])
        document.removeEventListener(s, interact);
    };
  }, []);
  useEffect(() => {
    if (!sessions.includes(page) || modal) return;
    const t = setInterval(() => {
      if (!document.hidden && Date.now() - lastActivity.current < 90000)
        patch((old) => updateTime(old, 1));
    }, 1000);
    return () => clearInterval(t);
  }, [page, modal, patch]);
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(db));
    } catch {
      warn(true);
    }
  }, [db]);
  useEffect(() => {
    document.documentElement.classList.toggle("large", p.large);
  }, [p.large]);
  function activate(person, add = false) {
    setDb((d) => ({
      current: person.id,
      people: add ? [...d.people, person] : d.people,
    }));
    go("home");
    notice("你好，" + person.name + "！");
  }
  function speak(text, slow = false, rate) {
    const fail = () => notice("朗读不可用，请检查设备的英语语音包和媒体音量。");
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance)
      return fail();
    try {
      document.querySelectorAll("audio").forEach((a) => a.pause());
      const system = window.speechSynthesis;
      system.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "en-US";
      u.rate = slow ? Math.min(0.6, p.speed * 0.74) : rate || p.speed;
      const voices = system.getVoices().filter((v) => /^en[-_]/i.test(v.lang));
      const pick =
        voices.find(
          (v) =>
            v.localService &&
            v.lang === "en-US" &&
            /Samantha|Ava|Zira|Jenny|Aria|Luna|Premium/i.test(v.name),
        ) ||
        voices.find((v) => v.localService && v.lang === "en-US") ||
        voices.find((v) => v.lang === "en-US") ||
        voices[0];
      if (pick) u.voice = pick;
      u.onerror = (e) => {
        if (
          !["interrupted", "canceled"].includes(e.error) &&
          voice.current === u
        )
          fail();
      };
      voice.current = u;
      system.speak(u);
    } catch {
      fail();
    }
  }
  function sound(type) {
    if (p.sfx) tone(type);
  }
  const seq = [
    ...courses.filter((c) => c.level >= p.level),
    ...courses.filter((c) => c.level < p.level),
  ];
  const current =
    courses.find((c) => c.id === p.current) ||
    seq.find((c) => !p.completed.includes(c.id)) ||
    seq[0];
  const lesson = courses.find((c) => c.id === lessonId) || current;
  function start(c) {
    patch({ current: c.id, level: c.level });
    go("lesson", { lessonId: c.id });
  }
  const isFav = (w) => p.fav.includes(wordKey(w));
  function toggleFav(w) {
    const k = wordKey(w);
    patch((old) => ({
      ...old,
      fav: old.fav.includes(k)
        ? old.fav.filter((i) => i !== k)
        : [...old.fav, k],
    }));
    notice(isFav(w) ? "已取消收藏" : "已收藏到我的词库");
  }
  const due = useMemo(() => reviewItems(p, words, today), [p.learned, today]);
  const pool = useMemo(
    () =>
      unique(
        courses.filter((c) => c.level === p.level).flatMap((c) => c.words),
      ),
    [p.level],
  );
  function practice(kind, list) {
    go(kind, {
      custom:
        list && kind === "review" && !list.every((w) => due.includes(w))
          ? shuffle(list)
          : list,
    });
  }
  function finish(result) {
    patch((old) => record(old, page, result, lessonId));
  }
  const onExit = (action) => {
    if (action === "next")
      start(courses[(courses.indexOf(lesson) + 1) % courses.length]);
    else go("home");
  };
  const shared = {
    speak,
    sound,
    notice,
    isFav,
    toggleFav,
    finish,
    onExit,
    autoplay: p.autoplay,
  };
  return (
    <>
      <Header {...{ profile: p, go, page, open }} />
      {noSave && (
        <div className="storage-alert">
          此浏览器未开启本地存储，关闭页面后进度将丢失。
        </div>
      )}
      <main className="shell main-y" key={p.id + "-" + (route.nonce || 0)}>
        {page === "home" && (
          <Home
            {...{ profile: p, go, open, start, current, practice, speak, due }}
          />
        )}
        {page === "courses" && (
          <CourseList profile={p} {...{ go, start, open }} />
        )}
        {page === "library" && (
          <Library
            profile={p}
            {...{ words, due, speak, toggleFav, isFav, practice }}
          />
        )}
        {page === "lesson" && (
          <Lesson
            {...shared}
            profileId={p.id}
            lesson={lesson}
            initialStep={p.steps[lesson.id] || 0}
            onStep={(step) =>
              patch((old) => ({
                ...old,
                current: lesson.id,
                steps: { ...old.steps, [lesson.id]: step },
              }))
            }
          />
        )}
        {page === "games" && <Games {...shared} pool={pool} />}
        {page === "reading" && <Reading {...shared} level={p.level} />}
        {["listen", "speak", "cards", "review"].includes(page) && (
          <Practice {...shared} kind={page} {...{ pool, custom }} />
        )}
      </main>
      {modal && (
        <Modal
          key={modal}
          profile={p}
          people={db.people}
          {...{ patch, open, modal, activate, go, speak, notice }}
          install={
            prompt
              ? async () => {
                  await prompt.prompt();
                  installPrompt(null);
                }
              : null
          }
        />
      )}
      {msg && !modal && (
        <div className="toast" role="status">
          {msg}
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
if (
  import.meta.env.PROD &&
  "serviceWorker" in navigator &&
  location.protocol !== "file:"
)
  window.addEventListener("load", () =>
    navigator.serviceWorker.register("./sw.js").catch(() => {}),
  );
