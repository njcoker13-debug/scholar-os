"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";

type Course = {
  id: string;
  name: string;
  currentGrade: number;
  finalWeight: number;
  targetGrade: number;
  credits: number;
};

type QuizItem = {
  id: string;
  gradeLevel: string;
  subject: string;
  category: string;
  question: string;
  answer: string;
};

type NoteItem = {
  id: string;
  title: string;
  subject: string;
  body: string;
};

function gradeToPoints(pct: number): number {
  if (pct >= 93) return 4.0;
  if (pct >= 90) return 3.7;
  if (pct >= 87) return 3.3;
  if (pct >= 83) return 3.0;
  if (pct >= 80) return 2.7;
  if (pct >= 77) return 2.3;
  if (pct >= 73) return 2.0;
  if (pct >= 70) return 1.7;
  if (pct >= 67) return 1.3;
  if (pct >= 65) return 1.0;
  return 0.0;
}

function neededOnFinal(current: number, weightPct: number, target: number): number | null {
  const w = weightPct / 100;
  if (w <= 0 || w >= 1) return null;
  return (target - current * (1 - w)) / w;
}

const DEFAULT_COURSES: Course[] = [
  { id: "1", name: "Math", currentGrade: 91, finalWeight: 20, targetGrade: 90, credits: 1 },
  { id: "2", name: "English", currentGrade: 88, finalWeight: 20, targetGrade: 90, credits: 1 },
];

const DEFAULT_ITEMS: QuizItem[] = [
  {
    id: "q1",
    gradeLevel: "8th Grade",
    subject: "German",
    category: "Greetings",
    question: "Wie geht es dir?",
    answer: "How are you doing?",
  },
  {
    id: "q2",
    gradeLevel: "8th Grade",
    subject: "German",
    category: "Greetings",
    question: "Danke schön",
    answer: "Thank you very much",
  },
  {
    id: "q3",
    gradeLevel: "8th Grade",
    subject: "Science",
    category: "Cells",
    question: "What makes energy in a cell?",
    answer: "Mitochondria",
  },
];

const DEFAULT_NOTES: NoteItem[] = [
  {
    id: "n1",
    title: "Quick Study Reminder",
    subject: "General",
    body: "Do short focused study blocks and test yourself before checking answers.",
  },
];

export default function ScholarOSPage() {
  const [tab, setTab] = useState<"home" | "quiz" | "notes">("home");

  // GPA & Timer
  const [courses, setCourses] = useState<Course[]>(DEFAULT_COURSES);
  const [name, setName] = useState("");
  const [currentGrade, setCurrentGrade] = useState("90");
  const [finalWeight, setFinalWeight] = useState("20");
  const [targetGrade, setTargetGrade] = useState("90");

  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  // Grade, Subject & Category Timed Test
  const [items, setItems] = useState<QuizItem[]>(DEFAULT_ITEMS);
  const [gradeLevelInput, setGradeLevelInput] = useState("8th Grade");
  const [subjectInput, setSubjectInput] = useState("German");
  const [categoryInput, setCategoryInput] = useState("Greetings");
  const [questionInput, setQuestionInput] = useState("");
  const [answerInput, setAnswerInput] = useState("");

  const [selectedCategory, setSelectedCategory] = useState("All");
  const [testMinutes, setTestMinutes] = useState("3");
  const [testSecondsLeft, setTestSecondsLeft] = useState(0);
  const [testRunning, setTestRunning] = useState(false);
  const [testQuestions, setTestQuestions] = useState<QuizItem[]>([]);
  const [testIndex, setTestIndex] = useState(0);
  const [userAnswer, setUserAnswer] = useState("");
  const [showTestAnswer, setShowTestAnswer] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  // Notes
  const [notes, setNotes] = useState<NoteItem[]>(DEFAULT_NOTES);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteSubject, setNoteSubject] = useState("German");
  const [noteBody, setNoteBody] = useState("");

  // Ambient Background Music (Web Audio API)
  const [musicOn, setMusicOn] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const musicTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    try {
      const c = localStorage.getItem("scholar_os_courses_v1");
      if (c) {
        const parsed = JSON.parse(c);
        if (Array.isArray(parsed) && parsed.length > 0) setCourses(parsed);
      }
      const q = localStorage.getItem("scholar_os_quiz_v3");
      if (q) {
        const parsed = JSON.parse(q);
        if (Array.isArray(parsed) && parsed.length > 0) setItems(parsed);
      }
      const n = localStorage.getItem("scholar_os_notes_v1");
      if (n) {
        const parsed = JSON.parse(n);
        if (Array.isArray(parsed) && parsed.length > 0) setNotes(parsed);
      }
    } catch {}
  }, []);

  useEffect(() => {
    localStorage.setItem("scholar_os_courses_v1", JSON.stringify(courses));
  }, [courses]);

  useEffect(() => {
    localStorage.setItem("scholar_os_quiz_v3", JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    localStorage.setItem("scholar_os_notes_v1", JSON.stringify(notes));
  }, [notes]);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          setRunning(false);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (!testRunning) return;
    const id = setInterval(() => {
      setTestSecondsLeft((s) => {
        if (s <= 1) {
          setTestRunning(false);
          setFinished(true);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [testRunning]);

  useEffect(() => {
    function playChord(freqs: number[]) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new Ctx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") {
        ctx.resume();
      }
      const now = ctx.currentTime;
      freqs.forEach((f) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(f, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.025, now + 0.4);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 2.8);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 2.9);
      });
    }

    if (musicOn) {
      const chords = [
        [220, 261.63, 329.63], // Am
        [174.61, 220, 261.63], // F
        [130.81, 196, 246.94], // Cmaj7ish
        [196, 246.94, 293.66], // G
      ];
      let step = 0;
      playChord(chords[0]);
      musicTimerRef.current = setInterval(() => {
        step = (step + 1) % chords.length;
        playChord(chords[step]);
      }, 3000);
    } else if (musicTimerRef.current) {
      clearInterval(musicTimerRef.current);
      musicTimerRef.current = null;
    }

    return () => {
      if (musicTimerRef.current) clearInterval(musicTimerRef.current);
    };
  }, [musicOn]);

  const totalCredits = courses.reduce((sum, c) => sum + (c.credits || 1), 0);
  const gpa = (
    courses.reduce((sum, c) => sum + gradeToPoints(c.currentGrade) * (c.credits || 1), 0) /
    totalCredits
  ).toFixed(2);

  const categories = ["All", ...Array.from(new Set(items.map((item) => item.category)))];

  function addCourse(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setCourses((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        name: name.trim(),
        currentGrade: Number(currentGrade) || 0,
        finalWeight: Number(finalWeight) || 0,
        targetGrade: Number(targetGrade) || 90,
        credits: 1,
      },
    ]);
    setName("");
  }

  function addQuizItem(e: React.FormEvent) {
    e.preventDefault();
    if (!questionInput.trim() || !answerInput.trim()) return;
    const cleanCat = categoryInput.trim() || "General";
    setItems((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        gradeLevel: gradeLevelInput.trim() || "General",
        subject: subjectInput.trim() || "General",
        category: cleanCat,
        question: questionInput.trim(),
        answer: answerInput.trim(),
      },
    ]);
    setSelectedCategory(cleanCat);
    setQuestionInput("");
    setAnswerInput("");
  }

  function startTimedTest() {
    const pool =
      selectedCategory === "All"
        ? [...items]
        : items.filter((item) => item.category.toLowerCase() === selectedCategory.toLowerCase());
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const minsNum = Math.max(1, Number(testMinutes) || 3);
    setTestQuestions(pool);
    setTestIndex(0);
    setUserAnswer("");
    setShowTestAnswer(false);
    setScore(0);
    setFinished(pool.length === 0);
    setTestSecondsLeft(minsNum * 60);
    setTestRunning(pool.length > 0);
  }

  function nextTestQuestion(countedRight: boolean) {
    const nextScore = countedRight ? score + 1 : score;
    setScore(nextScore);
    setUserAnswer("");
    setShowTestAnswer(false);
    if (testIndex + 1 >= testQuestions.length) {
      setTestRunning(false);
      setFinished(true);
    } else {
      setTestIndex((idx) => idx + 1);
    }
  }

  function addNote(e: React.FormEvent) {
    e.preventDefault();
    if (!noteTitle.trim() && !noteBody.trim()) return;
    setNotes((prev) => [
      {
        id: crypto.randomUUID(),
        title: noteTitle.trim() || "Untitled Note",
        subject: noteSubject.trim() || "General",
        body: noteBody.trim(),
      },
      ...prev,
    ]);
    setNoteTitle("");
    setNoteBody("");
  }

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  const tMins = String(Math.floor(testSecondsLeft / 60)).padStart(2, "0");
  const tSecs = String(testSecondsLeft % 60).padStart(2, "0");

  const activeTestCard = testQuestions[testIndex];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col md:flex-row">
      <aside className="w-full md:w-56 bg-blue-950/60 border-b md:border-b-0 md:border-r border-blue-900/60 p-4 flex md:flex-col justify-between gap-4">
        <div className="space-y-4">
          <div className="font-bold text-lg text-blue-300">Scholar OS</div>
          <div className="flex md:flex-col gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setTab("home")}
              className={`px-3 py-2 rounded-lg text-sm text-left cursor-pointer ${
                tab === "home" ? "bg-blue-600 text-white font-semibold" : "bg-slate-900 text-slate-300"
              }`}
            >
              GPA & Timer
            </button>
            <button
              type="button"
              onClick={() => setTab("quiz")}
              className={`px-3 py-2 rounded-lg text-sm text-left cursor-pointer ${
                tab === "quiz" ? "bg-blue-600 text-white font-semibold" : "bg-slate-900 text-slate-300"
              }`}
            >
              Timed Test
            </button>
            <button
              type="button"
              onClick={() => setTab("notes")}
              className={`px-3 py-2 rounded-lg text-sm text-left cursor-pointer ${
                tab === "notes" ? "bg-blue-600 text-white font-semibold" : "bg-slate-900 text-slate-300"
              }`}
            >
              Notes
            </button>
            <Link
              href="/about"
              className="px-3 py-2 rounded-lg text-sm bg-slate-900 text-slate-300 hover:bg-slate-800"
            >
              About & Tips
            </Link>
          </div>
        </div>

        <div className="space-y-2">
          <button
            type="button"
            onClick={() => setMusicOn((m) => !m)}
            className={`w-full px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
              musicOn
                ? "bg-blue-600 border-blue-400 text-white"
                : "bg-slate-900 border-blue-900/60 text-blue-200"
            }`}
          >
            {musicOn ? "Music: ON 🎶" : "Music: OFF 🔇"}
          </button>

          <div className="bg-slate-900 border border-blue-900/60 rounded-xl p-3">
            <div className="text-xs text-slate-400">GPA</div>
            <div className="text-xl font-bold text-blue-400">{gpa}</div>
          </div>
        </div>
      </aside>

      <main className="flex-1 p-6 md:p-8 max-w-4xl">
        {tab === "home" && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 bg-slate-900 border border-blue-900/50 rounded-2xl p-5 space-y-4">
              <h1 className="text-xl font-bold text-blue-200">Classes & Final Target</h1>

              <form onSubmit={addCourse} className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                <input
                  type="text"
                  placeholder="Class"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="col-span-2 sm:col-span-1 bg-slate-950 border border-blue-900/60 rounded-lg px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  placeholder="Now %"
                  value={currentGrade}
                  onChange={(e) => setCurrentGrade(e.target.value)}
                  className="bg-slate-950 border border-blue-900/60 rounded-lg px-2 py-2 text-sm"
                />
                <input
                  type="number"
                  placeholder="Final %"
                  value={finalWeight}
                  onChange={(e) => setFinalWeight(e.target.value)}
                  className="bg-slate-950 border border-blue-900/60 rounded-lg px-2 py-2 text-sm"
                />
                <input
                  type="number"
                  placeholder="Goal %"
                  value={targetGrade}
                  onChange={(e) => setTargetGrade(e.target.value)}
                  className="bg-slate-950 border border-blue-900/60 rounded-lg px-2 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-lg px-3 py-2 text-sm cursor-pointer"
                >
                  Add
                </button>
              </form>

              <div className="space-y-2">
                {courses.map((c) => {
                  const needed = neededOnFinal(c.currentGrade, c.finalWeight, c.targetGrade);
                  return (
                    <div
                      key={c.id}
                      className="flex items-center justify-between bg-slate-950 border border-blue-950 rounded-xl px-4 py-3 text-sm"
                    >
                      <div>
                        <div className="font-semibold">{c.name}</div>
                        <div className="text-xs text-slate-400">
                          Now {c.currentGrade}% • Final {c.finalWeight}% • Goal {c.targetGrade}%
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-semibold text-blue-300">
                          {needed === null ? "N/A" : `${needed.toFixed(1)}% needed`}
                        </span>
                        <button
                          type="button"
                          onClick={() => setCourses((prev) => prev.filter((x) => x.id !== c.id))}
                          className="text-xs text-slate-500 hover:text-red-400 cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-slate-900 border border-blue-900/50 rounded-2xl p-5 flex flex-col justify-between space-y-4">
              <div className="font-bold text-blue-200">Focus Timer</div>
              <div className="text-center text-4xl font-mono font-bold text-blue-400">
                {mins}:{secs}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setRunning((r) => !r)}
                  className="flex-1 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-lg py-2 text-sm cursor-pointer"
                >
                  {running ? "Pause" : "Start"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRunning(false);
                    setSecondsLeft(25 * 60);
                  }}
                  className="bg-slate-800 hover:bg-slate-700 rounded-lg px-3 py-2 text-sm cursor-pointer"
                >
                  Reset
                </button>
              </div>
            </div>
          </div>
        )}

        {tab === "quiz" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Left: Grade, Subject, Category & Question Builder */}
            <form
              onSubmit={addQuizItem}
              className="bg-slate-900 border border-blue-900/50 rounded-2xl p-5 space-y-3"
            >
              <div className="font-bold text-blue-200">1. Grade, Subject & Category</div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Grade (e.g., 8th Grade)"
                  value={gradeLevelInput}
                  onChange={(e) => setGradeLevelInput(e.target.value)}
                  className="bg-slate-950 border border-blue-900/60 rounded-lg px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  placeholder="Subject (e.g., German)"
                  value={subjectInput}
                  onChange={(e) => setSubjectInput(e.target.value)}
                  className="bg-slate-950 border border-blue-900/60 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <input
                type="text"
                placeholder="Category (e.g., Greetings, Algebra)"
                value={categoryInput}
                onChange={(e) => setCategoryInput(e.target.value)}
                className="w-full bg-slate-950 border border-blue-900/60 rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Question"
                value={questionInput}
                onChange={(e) => setQuestionInput(e.target.value)}
                className="w-full bg-slate-950 border border-blue-900/60 rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Answer"
                value={answerInput}
                onChange={(e) => setAnswerInput(e.target.value)}
                className="w-full bg-slate-950 border border-blue-900/60 rounded-lg px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-lg py-2 text-sm cursor-pointer"
              >
                Save Question
              </button>
            </form>

            {/* Right: Timed Category Test */}
            <div className="bg-slate-900 border border-blue-900/50 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="font-bold text-blue-200">2. Timed Test</div>
                <div className="font-mono text-sm font-bold text-blue-400">
                  {tMins}:{tSecs}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="col-span-2 bg-slate-950 border border-blue-900/60 rounded-lg px-2 py-2 text-sm"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min="1"
                  max="60"
                  placeholder="Min"
                  value={testMinutes}
                  onChange={(e) => setTestMinutes(e.target.value)}
                  title="Test time in minutes"
                  className="bg-slate-950 border border-blue-900/60 rounded-lg px-2 py-2 text-sm"
                />
              </div>

              <button
                type="button"
                onClick={startTimedTest}
                className="w-full bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-lg py-2 text-sm cursor-pointer"
              >
                Start Timed Test
              </button>

              {finished && testQuestions.length > 0 ? (
                <div className="bg-slate-950 border border-blue-900/60 rounded-xl p-4 space-y-2">
                  <div className="font-bold text-blue-300">Test Finished!</div>
                  <div className="text-2xl font-bold">
                    Score: {score} / {testQuestions.length}
                  </div>
                </div>
              ) : activeTestCard ? (
                <div className="bg-slate-950 border border-blue-900/60 rounded-xl p-4 space-y-3">
                  <div className="text-xs text-blue-400">
                    {activeTestCard.gradeLevel} • {activeTestCard.subject} • {activeTestCard.category}
                  </div>
                  <div className="font-semibold">{activeTestCard.question}</div>
                  <input
                    type="text"
                    placeholder="Type answer..."
                    value={userAnswer}
                    onChange={(e) => setUserAnswer(e.target.value)}
                    className="w-full bg-slate-900 border border-blue-900/60 rounded-lg px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowTestAnswer((s) => !s)}
                    className="text-xs text-blue-300 underline cursor-pointer"
                  >
                    {showTestAnswer ? "Hide Answer" : "Show Answer"}
                  </button>
                  {showTestAnswer && (
                    <div className="text-sm text-blue-200 bg-slate-900 p-2 rounded-lg">
                      {activeTestCard.answer}
                    </div>
                  )}
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => nextTestQuestion(false)}
                      className="flex-1 bg-slate-800 hover:bg-slate-700 rounded-lg py-2 text-xs font-semibold cursor-pointer"
                    >
                      Missed
                    </button>
                    <button
                      type="button"
                      onClick={() => nextTestQuestion(true)}
                      className="flex-1 bg-blue-600 hover:bg-blue-500 text-white rounded-lg py-2 text-xs font-semibold cursor-pointer"
                    >
                      Got It
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-xs text-slate-400 bg-slate-950 border border-blue-950 rounded-xl p-4">
                  Pick a category + minutes and click <span className="text-blue-300 font-semibold">Start Timed Test</span>.
                </div>
              )}
            </div>
          </div>
        )}

        {tab === "notes" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <form
              onSubmit={addNote}
              className="bg-slate-900 border border-blue-900/50 rounded-2xl p-5 space-y-3"
            >
              <div className="font-bold text-blue-200">Take a Note</div>
              <input
                type="text"
                placeholder="Note title"
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                className="w-full bg-slate-950 border border-blue-900/60 rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Subject (e.g., German, History)"
                value={noteSubject}
                onChange={(e) => setNoteSubject(e.target.value)}
                className="w-full bg-slate-950 border border-blue-900/60 rounded-lg px-3 py-2 text-sm"
              />
              <textarea
                rows={4}
                placeholder="Write your notes here..."
                value={noteBody}
                onChange={(e) => setNoteBody(e.target.value)}
                className="w-full bg-slate-950 border border-blue-900/60 rounded-lg px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-lg py-2 text-sm cursor-pointer"
              >
                Save Note
              </button>
            </form>

            <div className="space-y-3">
              {notes.map((n) => (
                <div
                  key={n.id}
                  className="bg-slate-900 border border-blue-900/50 rounded-2xl p-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <div className="font-bold text-blue-200">{n.title}</div>
                    <button
                      type="button"
                      onClick={() => setNotes((prev) => prev.filter((x) => x.id !== n.id))}
                      className="text-xs text-slate-500 hover:text-red-400 cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                  <div className="text-xs text-blue-400">{n.subject}</div>
                  <p className="text-sm text-slate-300 whitespace-pre-wrap">{n.body}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}