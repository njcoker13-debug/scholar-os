"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";

type Course = {
  id: string;
  name: string;
  currentGrade: number;
  finalWeight: number;
  targetGrade: number;
  credits: number;
};

type Flashcard = {
  id: string;
  deck: string;
  front: string;
  back: string;
  mastered: boolean;
};

type TabView = "dashboard" | "quiz";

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

const DEFAULT_CARDS: Flashcard[] = [
  {
    id: "c1",
    deck: "German",
    front: "Wie geht es dir?",
    back: "How are you doing?",
    mastered: false,
  },
  {
    id: "c2",
    deck: "Study Rules",
    front: "Why check needed final score early?",
    back: "So you don't waste hours cramming a class that already hits your target grade.",
    mastered: false,
  },
];

export default function ScholarOSPage() {
  const [activeTab, setActiveTab] = useState<TabView>("dashboard");

  // GPA & Final Grade State
  const [courses, setCourses] = useState<Course[]>(DEFAULT_COURSES);
  const [name, setName] = useState("");
  const [currentGrade, setCurrentGrade] = useState("90");
  const [finalWeight, setFinalWeight] = useState("20");
  const [targetGrade, setTargetGrade] = useState("90");
  const [credits, setCredits] = useState("1");

  // Focus Timer State
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  // Self-Quiz / Flashcards State
  const [cards, setCards] = useState<Flashcard[]>(DEFAULT_CARDS);
  const [deckInput, setDeckInput] = useState("General");
  const [frontInput, setFrontInput] = useState("");
  const [backInput, setBackInput] = useState("");
  const [cardIndex, setCardIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);

  useEffect(() => {
    const savedCourses = localStorage.getItem("scholar_os_courses_v1");
    if (savedCourses) {
      try {
        const parsed = JSON.parse(savedCourses);
        if (Array.isArray(parsed) && parsed.length > 0) setCourses(parsed);
      } catch {
        // ignore invalid storage
      }
    }

    const savedCards = localStorage.getItem("scholar_os_cards_v1");
    if (savedCards) {
      try {
        const parsed = JSON.parse(savedCards);
        if (Array.isArray(parsed) && parsed.length > 0) setCards(parsed);
      } catch {
        // ignore invalid storage
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("scholar_os_courses_v1", JSON.stringify(courses));
  }, [courses]);

  useEffect(() => {
    localStorage.setItem("scholar_os_cards_v1", JSON.stringify(cards));
  }, [cards]);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  const totalCredits = courses.reduce((sum, c) => sum + (Number(c.credits) || 0), 0);
  const gpa =
    totalCredits > 0
      ? (
          courses.reduce(
            (sum, c) => sum + gradeToPoints(Number(c.currentGrade) || 0) * (Number(c.credits) || 0),
            0
          ) / totalCredits
        ).toFixed(2)
      : "0.00";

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
        credits: Number(credits) || 1,
      },
    ]);
    setName("");
  }

  function removeCourse(id: string) {
    setCourses((prev) => prev.filter((c) => c.id !== id));
  }

  function addCard(e: React.FormEvent) {
    e.preventDefault();
    if (!frontInput.trim() || !backInput.trim()) return;
    const next: Flashcard = {
      id: crypto.randomUUID(),
      deck: deckInput.trim() || "General",
      front: frontInput.trim(),
      back: backInput.trim(),
      mastered: false,
    };
    setCards((prev) => [...prev, next]);
    setFrontInput("");
    setBackInput("");
    setShowAnswer(false);
  }

  function nextCard(markMastered?: boolean) {
    if (cards.length === 0) return;
    if (typeof markMastered === "boolean") {
      const targetId = cards[cardIndex]?.id;
      if (targetId) {
        setCards((prev) =>
          prev.map((item) => (item.id === targetId ? { ...item, mastered: markMastered } : item))
        );
      }
    }
    setShowAnswer(false);
    setCardIndex((prev) => (prev + 1) % cards.length);
  }

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  const safeIndex = cards.length > 0 ? cardIndex % cards.length : 0;
  const activeCard = cards[safeIndex];
  const masteredCount = cards.filter((c) => c.mastered).length;

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-zinc-900/90 border-b md:border-b-0 md:border-r border-zinc-800 p-5 flex flex-col justify-between gap-6">
        <div className="space-y-6">
          <div>
            <div className="text-xl font-bold tracking-tight text-white">Scholar OS</div>
            <div className="text-xs text-zinc-400">Student Command Center</div>
          </div>

          <nav className="flex md:flex-col gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("dashboard")}
              className={`flex-1 md:flex-none text-left px-3.5 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                activeTab === "dashboard"
                  ? "bg-emerald-500 text-zinc-950 font-semibold"
                  : "bg-zinc-950/60 text-zinc-300 hover:bg-zinc-800"
              }`}
            >
              GPA & Timer
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("quiz")}
              className={`flex-1 md:flex-none text-left px-3.5 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                activeTab === "quiz"
                  ? "bg-emerald-500 text-zinc-950 font-semibold"
                  : "bg-zinc-950/60 text-zinc-300 hover:bg-zinc-800"
              }`}
            >
              Self-Quiz ({cards.length})
            </button>

            <Link
              href="/about"
              className="flex-1 md:flex-none text-left px-3.5 py-2.5 rounded-xl text-sm font-medium bg-zinc-950/60 text-zinc-300 hover:bg-zinc-800 transition"
            >
              About & Tips
            </Link>
          </nav>
        </div>

        <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-3.5 space-y-1">
          <div className="text-xs text-zinc-400">Estimated GPA</div>
          <div className="text-xl font-bold text-emerald-400">{gpa}</div>
          <div className="text-xs text-zinc-500">
            Mastered cards: {masteredCount}/{cards.length}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 md:p-10">
        <div className="max-w-4xl mx-auto space-y-8">
          {activeTab === "dashboard" ? (
            <>
              <header className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-5">
                <div>
                  <h1 className="text-2xl font-bold tracking-tight">GPA & Focus Dashboard</h1>
                  <p className="text-sm text-zinc-400">
                    Final exam score math + 25-minute focus sprints
                  </p>
                </div>
                <div className="bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2 text-right">
                  <div className="text-xs text-zinc-400">Estimated GPA (4.0 scale)</div>
                  <div className="text-2xl font-bold text-emerald-400">{gpa}</div>
                </div>
              </header>

              <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="md:col-span-2 bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-4">
                  <h2 className="font-semibold text-lg">Classes & Final Exam Target</h2>

                  <form onSubmit={addCourse} className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                    <input
                      type="text"
                      placeholder="Class name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="col-span-2 bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm"
                    />
                    <input
                      type="number"
                      step="0.1"
                      placeholder="Now %"
                      value={currentGrade}
                      onChange={(e) => setCurrentGrade(e.target.value)}
                      title="Current grade %"
                      className="bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-2 text-sm"
                    />
                    <input
                      type="number"
                      placeholder="Final %"
                      value={finalWeight}
                      onChange={(e) => setFinalWeight(e.target.value)}
                      title="Final exam weight %"
                      className="bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-2 text-sm"
                    />
                    <input
                      type="number"
                      placeholder="Goal %"
                      value={targetGrade}
                      onChange={(e) => setTargetGrade(e.target.value)}
                      title="Target overall grade %"
                      className="bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      className="bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold rounded-lg px-3 py-2 text-sm cursor-pointer"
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
                          className="flex items-center justify-between bg-zinc-950 border border-zinc-800/80 rounded-xl px-4 py-3 text-sm"
                        >
                          <div>
                            <div className="font-medium">{c.name}</div>
                            <div className="text-xs text-zinc-400">
                              Current: {c.currentGrade}% • Final weight: {c.finalWeight}% • Goal:{" "}
                              {c.targetGrade}%
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                            <div className="text-right">
                              <div className="text-xs text-zinc-400">Need on final</div>
                              <div className="font-semibold text-amber-300">
                                {needed === null ? "N/A" : `${needed.toFixed(1)}%`}
                              </div>
                            </div>
                            <button
                              onClick={() => removeCourse(c.id)}
                              className="text-xs text-zinc-500 hover:text-red-400 cursor-pointer"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 flex flex-col justify-between space-y-4">
                  <div>
                    <h2 className="font-semibold text-lg">Focus Timer</h2>
                    <p className="text-xs text-zinc-400">25-minute study sprint</p>
                  </div>
                  <div className="text-center py-4">
                    <div className="text-5xl font-mono font-bold tracking-wider">
                      {mins}:{secs}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setRunning((r) => !r)}
                      className="flex-1 bg-zinc-100 hover:bg-white text-zinc-950 font-semibold rounded-lg py-2 text-sm cursor-pointer"
                    >
                      {running ? "Pause" : "Start"}
                    </button>
                    <button
                      onClick={() => {
                        setRunning(false);
                        setSecondsLeft(25 * 60);
                      }}
                      className="bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-lg px-3 py-2 text-sm cursor-pointer"
                    >
                      Reset
                    </button>
                  </div>
                </div>
              </section>
            </>
          ) : (
            <>
              <header className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-5">
                <div>
                  <h1 className="text-2xl font-bold tracking-tight">Self-Quiz Deck</h1>
                  <p className="text-sm text-zinc-400">
                    Test yourself before quizzes, exams, or vocab checks
                  </p>
                </div>
                <div className="bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2 text-right">
                  <div className="text-xs text-zinc-400">Mastered</div>
                  <div className="text-2xl font-bold text-emerald-400">
                    {masteredCount} / {cards.length}
                  </div>
                </div>
              </header>

              <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Active Quiz Card */}
                <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 flex flex-col justify-between space-y-6">
                  {activeCard ? (
                    <>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between text-xs text-zinc-400">
                          <span className="bg-zinc-950 border border-zinc-800 px-2.5 py-1 rounded-lg">
                            {activeCard.deck}
                          </span>
                          <span>
                            Card {safeIndex + 1} of {cards.length}
                            {activeCard.mastered ? " • Mastered" : ""}
                          </span>
                        </div>

                        <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-6 min-h-40 flex flex-col justify-center space-y-3">
                          <div className="text-xs uppercase tracking-wider text-zinc-500">
                            {showAnswer ? "Answer" : "Question"}
                          </div>
                          <div className="text-lg font-medium text-zinc-100">
                            {showAnswer ? activeCard.back : activeCard.front}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <button
                          type="button"
                          onClick={() => setShowAnswer((s) => !s)}
                          className="w-full bg-zinc-100 hover:bg-white text-zinc-950 font-semibold rounded-xl py-2.5 text-sm cursor-pointer"
                        >
                          {showAnswer ? "Hide Answer" : "Reveal Answer"}
                        </button>

                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => nextCard(false)}
                            className="bg-zinc-800 hover:bg-zinc-700 text-amber-300 font-medium rounded-xl py-2 text-sm cursor-pointer"
                          >
                            Review Again
                          </button>
                          <button
                            type="button"
                            onClick={() => nextCard(true)}
                            className="bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 font-medium rounded-xl py-2 text-sm cursor-pointer"
                          >
                            Got It
                          </button>
                        </div>
                      </div>
                    </>
                  ) : (
                    <p className="text-sm text-zinc-400">Add a card on the right to start quizzing yourself.</p>
                  )}
                </div>

                {/* Add New Flashcard */}
                <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 space-y-4">
                  <div>
                    <h2 className="font-semibold text-lg">Add Quiz Card</h2>
                    <p className="text-xs text-zinc-400">Saved automatically in your browser</p>
                  </div>

                  <form onSubmit={addCard} className="space-y-3">
                    <div>
                      <label className="block text-xs text-zinc-400 mb-1">Subject / Deck</label>
                      <input
                        type="text"
                        placeholder="e.g., German, Biology, History"
                        value={deckInput}
                        onChange={(e) => setDeckInput(e.target.value)}
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-zinc-400 mb-1">Question / Prompt</label>
                      <input
                        type="text"
                        placeholder="Type a question or term..."
                        value={frontInput}
                        onChange={(e) => setFrontInput(e.target.value)}
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-zinc-400 mb-1">Answer</label>
                      <textarea
                        rows={3}
                        placeholder="Type the answer..."
                        value={backInput}
                        onChange={(e) => setBackInput(e.target.value)}
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold rounded-lg py-2.5 text-sm cursor-pointer"
                    >
                      Add Card to Deck
                    </button>
                  </form>
                </div>
              </section>
            </>
          )}
        </div>
      </main>
    </div>
  );
}