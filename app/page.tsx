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

type QuestionCard = {
  id: string;
  grade: string;
  subject: string;
  mode: "self" | "assisted";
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

function buildAssistedQuestions(
  topicRaw: string,
  grade: string,
  subject: string
): QuestionCard[] {
  const topic = topicRaw.trim() || "Main Ideas";
  const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  return [
    {
      id: `${stamp}-1`,
      grade,
      subject,
      mode: "assisted",
      question: `(${grade} ${subject}) What is the main definition or core idea of ${topic}?`,
      answer: `${topic} is a key concept in ${subject} that explains how the system or rule works in practice.`,
    },
    {
      id: `${stamp}-2`,
      grade,
      subject,
      mode: "assisted",
      question: `(${grade} ${subject}) Give one real-world example of ${topic}.`,
      answer: `A clear example of ${topic} shows how it applies outside a textbook problem or test question.`,
    },
    {
      id: `${stamp}-3`,
      grade,
      subject,
      mode: "assisted",
      question: `(${grade} ${subject}) What is a common mistake students make with ${topic}?`,
      answer: `Rushing past definitions or skipping steps/evidence when applying ${topic}.`,
    },
  ];
}

const DEFAULT_COURSES: Course[] = [
  { id: "1", name: "Math", currentGrade: 91, finalWeight: 20, targetGrade: 90, credits: 1 },
  { id: "2", name: "English", currentGrade: 88, finalWeight: 20, targetGrade: 90, credits: 1 },
];

const DEFAULT_CARDS: QuestionCard[] = [
  {
    id: "init-1",
    grade: "8th Grade",
    subject: "Science",
    mode: "self",
    question: "What organelle makes energy (ATP) in a cell?",
    answer: "Mitochondria",
  },
];

const DEFAULT_NOTES: NoteItem[] = [
  {
    id: "n1",
    title: "Study Checklist",
    subject: "General",
    body: "Pick grade + subject, generate or write questions, and beat the timer.",
  },
];

const GRADES = [
  "6th Grade",
  "7th Grade",
  "8th Grade",
  "9th Grade",
  "10th Grade",
  "11th Grade",
  "12th Grade",
  "Early College",
];

const SUBJECTS = ["Math", "Science", "English", "World History", "Civics"];

export default function ScholarOSPage() {
  const [tab, setTab] = useState<"home" | "setup" | "notes">("home");

  // GPA & Focus Timer
  const [courses, setCourses] = useState<Course[]>(DEFAULT_COURSES);
  const [name, setName] = useState("");
  const [currentGrade, setCurrentGrade] = useState("90");
  const [finalWeight, setFinalWeight] = useState("20");
  const [targetGrade, setTargetGrade] = useState("90");

  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  // Test Setup Screen State
  const [selectedGrade, setSelectedGrade] = useState("8th Grade");
  const [selectedSubject, setSelectedSubject] = useState("Science");
  const [setupMode, setSetupMode] = useState<"self" | "assisted">("self");

  // Self Setup inputs
  const [selfQuestion, setSelfQuestion] = useState("");
  const [selfAnswer, setSelfAnswer] = useState("");

  // Assisted Setup inputs
  const [studyTopic, setStudyTopic] = useState("");

  // Question Bank & Active Timed Test
  const [bank, setBank] = useState<QuestionCard[]>(DEFAULT_CARDS);
  const [testMinutes, setTestMinutes] = useState("3");
  const [testSecondsLeft, setTestSecondsLeft] = useState(0);
  const [testRunning, setTestRunning] = useState(false);
  const [activeTest, setActiveTest] = useState<QuestionCard[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [userGuess, setUserGuess] = useState("");
  const [revealAnswer, setRevealAnswer] = useState(false);
  const [score, setScore] = useState(0);
  const [testDone, setTestDone] = useState(false);

  // Notes
  const [notes, setNotes] = useState<NoteItem[]>(DEFAULT_NOTES);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteSubject, setNoteSubject] = useState("Science");
  const [noteBody, setNoteBody] = useState("");

  // Ambient Background Music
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
      const b = localStorage.getItem("scholar_os_bank_v1");
      if (b) {
        const parsed = JSON.parse(b);
        if (Array.isArray(parsed) && parsed.length > 0) setBank(parsed);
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
    localStorage.setItem("scholar_os_bank_v1", JSON.stringify(bank));
  }, [bank]);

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
          setTestDone(true);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [testRunning]);

  useEffect(() => {
    function playChord(freqs: number[]) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new Ctx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") ctx.resume();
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
        [220, 261.63, 329.63],
        [174.61, 220, 261.63],
        [130.81, 196, 246.94],
        [196, 246.94, 293.66],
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

  function handleSelfAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!selfQuestion.trim() || !selfAnswer.trim()) return;
    const newCard: QuestionCard = {
      id: crypto.randomUUID(),
      grade: selectedGrade,
      subject: selectedSubject,
      mode: "self",
      question: selfQuestion.trim(),
      answer: selfAnswer.trim(),
    };
    setBank((prev) => [newCard, ...prev]);
    setSelfQuestion("");
    setSelfAnswer("");
  }

  function handleAssistedGenerate(e: React.FormEvent) {
    e.preventDefault();
    if (!studyTopic.trim()) return;
    const generated = buildAssistedQuestions(studyTopic, selectedGrade, selectedSubject);
    setBank((prev) => [...generated, ...prev]);
    setStudyTopic("");
  }

  function launchTimedTest() {
    const matching = bank.filter(
      (item) => item.grade === selectedGrade && item.subject === selectedSubject
    );
    const pool = matching.length > 0 ? [...matching] : [...bank];
    const minsNum = Math.max(1, Number(testMinutes) || 3);
    setActiveTest(pool);
    setQIndex(0);
    setUserGuess("");
    setRevealAnswer(false);
    setScore(0);
    setTestDone(pool.length === 0);
    setTestSecondsLeft(minsNum * 60);
    setTestRunning(pool.length > 0);
  }

  function submitQuestion(correct: boolean) {
    const nextScore = correct ? score + 1 : score;
    setScore(nextScore);
    setUserGuess("");
    setRevealAnswer(false);
    if (qIndex + 1 >= activeTest.length) {
      setTestRunning(false);
      setTestDone(true);
    } else {
      setQIndex((i) => i + 1);
    }
  }

  function addNote(e: React.FormEvent) {
    e.preventDefault();
    if (!noteTitle.trim() && !noteBody.trim()) return;
    setNotes((prev) => [
      {
        id: crypto.randomUUID(),
        title: noteTitle.trim() || "Untitled Note",
        subject: noteSubject.trim() || selectedSubject,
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

  const currentQ = activeTest[qIndex];
  const matchingCount = bank.filter(
    (item) => item.grade === selectedGrade && item.subject === selectedSubject
  ).length;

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
              onClick={() => setTab("setup")}
              className={`px-3 py-2 rounded-lg text-sm text-left cursor-pointer ${
                tab === "setup" ? "bg-blue-600 text-white font-semibold" : "bg-slate-900 text-slate-300"
              }`}
            >
              Test Setup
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

      <main className="flex-1 p-6 md:p-8 max-w-4xl space-y-6">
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

        {tab === "setup" && (
          <div className="space-y-6">
            {/* Test Setup Screen */}
            <div className="bg-slate-900 border border-blue-900/60 rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h1 className="text-xl font-bold text-blue-200">Test Setup Screen</h1>
                <span className="text-xs text-blue-300">
                  {matchingCount} saved for {selectedGrade} • {selectedSubject}
                </span>
              </div>

              {/* 1. Grade & Subject */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">1. Select Grade</label>
                  <select
                    value={selectedGrade}
                    onChange={(e) => setSelectedGrade(e.target.value)}
                    className="w-full bg-slate-950 border border-blue-900/60 rounded-lg px-3 py-2 text-sm"
                  >
                    {GRADES.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">2. Select Subject</label>
                  <select
                    value={selectedSubject}
                    onChange={(e) => setSelectedSubject(e.target.value)}
                    className="w-full bg-slate-950 border border-blue-900/60 rounded-lg px-3 py-2 text-sm"
                  >
                    {SUBJECTS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* 2. Choose Self Setup vs Assisted */}
              <div>
                <label className="block text-xs text-slate-400 mb-1">3. Choose Setup Type</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSetupMode("self")}
                    className={`py-2.5 px-3 rounded-xl text-sm font-semibold border cursor-pointer ${
                      setupMode === "self"
                        ? "bg-blue-600 border-blue-400 text-white"
                        : "bg-slate-950 border-blue-900/60 text-slate-300"
                    }`}
                  >
                    Self Setup
                  </button>
                  <button
                    type="button"
                    onClick={() => setSetupMode("assisted")}
                    className={`py-2.5 px-3 rounded-xl text-sm font-semibold border cursor-pointer ${
                      setupMode === "assisted"
                        ? "bg-blue-600 border-blue-400 text-white"
                        : "bg-slate-950 border-blue-900/60 text-slate-300"
                    }`}
                  >
                    Assisted (Auto-Generate)
                  </button>
                </div>
              </div>

              {setupMode === "self" ? (
                <form onSubmit={handleSelfAdd} className="space-y-3 pt-1">
                  <input
                    type="text"
                    placeholder="Write your question..."
                    value={selfQuestion}
                    onChange={(e) => setSelfQuestion(e.target.value)}
                    className="w-full bg-slate-950 border border-blue-900/60 rounded-lg px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Write the answer..."
                    value={selfAnswer}
                    onChange={(e) => setSelfAnswer(e.target.value)}
                    className="w-full bg-slate-950 border border-blue-900/60 rounded-lg px-3 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    className="bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-lg px-4 py-2 text-sm cursor-pointer"
                  >
                    Add Question to Test
                  </button>
                </form>
              ) : (
                <form onSubmit={handleAssistedGenerate} className="space-y-3 pt-1">
                  <input
                    type="text"
                    placeholder="What do you want to study? (e.g., fractions, photosynthesis, checks and balances)"
                    value={studyTopic}
                    onChange={(e) => setStudyTopic(e.target.value)}
                    className="w-full bg-slate-950 border border-blue-900/60 rounded-lg px-3 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    className="bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-lg px-4 py-2 text-sm cursor-pointer"
                  >
                    Generate Questions & Answers
                  </button>
                </form>
              )}
            </div>

            {/* Timed Test Runner */}
            <div className="bg-slate-900 border border-blue-900/60 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="font-bold text-blue-200">Timed Test</div>
                <div className="font-mono text-base font-bold text-blue-400">
                  {tMins}:{tSecs}
                </div>
              </div>

              <div className="flex gap-2">
                <input
                  type="number"
                  min="1"
                  max="60"
                  value={testMinutes}
                  onChange={(e) => setTestMinutes(e.target.value)}
                  className="w-24 bg-slate-950 border border-blue-900/60 rounded-lg px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  onClick={launchTimedTest}
                  className="flex-1 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-lg px-4 py-2 text-sm cursor-pointer"
                >
                  Start Timed Test
                </button>
              </div>

              {testDone && activeTest.length > 0 ? (
                <div className="bg-slate-950 border border-blue-900/60 rounded-xl p-4 space-y-2">
                  <div className="font-bold text-blue-300">Time / Test Complete</div>
                  <div className="text-2xl font-bold">
                    Score: {score} / {activeTest.length}
                  </div>
                </div>
              ) : currentQ ? (
                <div className="bg-slate-950 border border-blue-900/60 rounded-xl p-4 space-y-3">
                  <div className="text-xs text-blue-400">
                    {currentQ.grade} • {currentQ.subject} • Question {qIndex + 1} of {activeTest.length}
                  </div>
                  <div className="font-semibold">{currentQ.question}</div>
                  <input
                    type="text"
                    placeholder="Type your answer..."
                    value={userGuess}
                    onChange={(e) => setUserGuess(e.target.value)}
                    className="w-full bg-slate-900 border border-blue-900/60 rounded-lg px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setRevealAnswer((r) => !r)}
                    className="text-xs text-blue-300 underline cursor-pointer"
                  >
                    {revealAnswer ? "Hide Answer" : "Show Answer"}
                  </button>
                  {revealAnswer && (
                    <div className="text-sm text-blue-200 bg-slate-900 p-2.5 rounded-lg">
                      {currentQ.answer}
                    </div>
                  )}
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => submitQuestion(false)}
                      className="flex-1 bg-slate-800 hover:bg-slate-700 rounded-lg py-2 text-xs font-semibold cursor-pointer"
                    >
                      Missed
                    </button>
                    <button
                      type="button"
                      onClick={() => submitQuestion(true)}
                      className="flex-1 bg-blue-600 hover:bg-blue-500 text-white rounded-lg py-2 text-xs font-semibold cursor-pointer"
                    >
                      Got It
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-xs text-slate-400 bg-slate-950 border border-blue-950 rounded-xl p-4">
                  Add or generate questions above, pick your minutes, and click{" "}
                  <span className="text-blue-300 font-semibold">Start Timed Test</span>.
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
                placeholder="Subject"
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