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

type QuizItem = {
  id: string;
  category: string;
  question: string;
  answer: string;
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
  { id: "q1", category: "German", question: "Wie geht es dir?", answer: "How are you doing?" },
  { id: "q2", category: "German", question: "Danke schön", answer: "Thank you very much" },
  { id: "q3", category: "Science", question: "What is the powerhouse of the cell?", answer: "Mitochondria" },
];

export default function ScholarOSPage() {
  const [tab, setTab] = useState<"home" | "quiz">("home");

  const [courses, setCourses] = useState<Course[]>(DEFAULT_COURSES);
  const [name, setName] = useState("");
  const [currentGrade, setCurrentGrade] = useState("90");
  const [finalWeight, setFinalWeight] = useState("20");
  const [targetGrade, setTargetGrade] = useState("90");

  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  const [items, setItems] = useState<QuizItem[]>(DEFAULT_ITEMS);
  const [categoryInput, setCategoryInput] = useState("German");
  const [questionInput, setQuestionInput] = useState("");
  const [answerInput, setAnswerInput] = useState("");

  const [selectedCategory, setSelectedCategory] = useState("All");
  const [testQuestions, setTestQuestions] = useState<QuizItem[]>([]);
  const [testIndex, setTestIndex] = useState(0);
  const [userAnswer, setUserAnswer] = useState("");
  const [showTestAnswer, setShowTestAnswer] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    try {
      const c = localStorage.getItem("scholar_os_courses_v1");
      if (c) {
        const parsed = JSON.parse(c);
        if (Array.isArray(parsed) && parsed.length > 0) setCourses(parsed);
      }
      const q = localStorage.getItem("scholar_os_quiz_v2");
      if (q) {
        const parsed = JSON.parse(q);
        if (Array.isArray(parsed) && parsed.length > 0) setItems(parsed);
      }
    } catch {}
  }, []);

  useEffect(() => {
    localStorage.setItem("scholar_os_courses_v1", JSON.stringify(courses));
  }, [courses]);

  useEffect(() => {
    localStorage.setItem("scholar_os_quiz_v2", JSON.stringify(items));
  }, [items]);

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
        category: cleanCat,
        question: questionInput.trim(),
        answer: answerInput.trim(),
      },
    ]);
    setSelectedCategory(cleanCat);
    setQuestionInput("");
    setAnswerInput("");
  }

  function startTest() {
    const pool =
      selectedCategory === "All"
        ? [...items]
        : items.filter((item) => item.category.toLowerCase() === selectedCategory.toLowerCase());
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    setTestQuestions(pool);
    setTestIndex(0);
    setUserAnswer("");
    setShowTestAnswer(false);
    setScore(0);
    setFinished(pool.length === 0);
  }

  function nextTestQuestion(countedRight: boolean) {
    const nextScore = countedRight ? score + 1 : score;
    setScore(nextScore);
    setUserAnswer("");
    setShowTestAnswer(false);
    if (testIndex + 1 >= testQuestions.length) {
      setFinished(true);
    } else {
      setTestIndex((idx) => idx + 1);
    }
  }

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");
  const activeTestCard = testQuestions[testIndex];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col md:flex-row">
      <aside className="w-full md:w-56 bg-blue-950/60 border-b md:border-b-0 md:border-r border-blue-900/60 p-4 flex md:flex-col justify-between gap-4">
        <div className="space-y-4">
          <div className="font-bold text-lg text-blue-300">Scholar OS</div>
          <div className="flex md:flex-col gap-2">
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
              Category Test
            </button>
            <Link
              href="/about"
              className="px-3 py-2 rounded-lg text-sm bg-slate-900 text-slate-300 hover:bg-slate-800"
            >
              About & Tips
            </Link>
          </div>
        </div>

        <div className="bg-slate-900 border border-blue-900/60 rounded-xl p-3">
          <div className="text-xs text-slate-400">GPA</div>
          <div className="text-xl font-bold text-blue-400">{gpa}</div>
        </div>
      </aside>

      <main className="flex-1 p-6 md:p-8 max-w-4xl">
        {tab === "home" ? (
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
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* 1. Put in Categories & Questions */}
            <form
              onSubmit={addQuizItem}
              className="bg-slate-900 border border-blue-900/50 rounded-2xl p-5 space-y-3"
            >
              <div className="font-bold text-blue-200">1. Add Category & Questions</div>
              <input
                type="text"
                placeholder="Category (e.g., German, Math, History)"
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
                Save to Category
              </button>

              <div className="pt-2 text-xs text-slate-400">
                Saved questions: {items.length} across {Math.max(0, categories.length - 1)} categories
              </div>
            </form>

            {/* 2. Pick Category & Take Generated Test */}
            <div className="bg-slate-900 border border-blue-900/50 rounded-2xl p-5 space-y-4">
              <div className="font-bold text-blue-200">2. Make a Test by Category</div>

              <div className="flex gap-2">
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="flex-1 bg-slate-950 border border-blue-900/60 rounded-lg px-3 py-2 text-sm"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={startTest}
                  className="bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-lg px-4 py-2 text-sm cursor-pointer"
                >
                  Generate Test
                </button>
              </div>

              {finished && testQuestions.length > 0 ? (
                <div className="bg-slate-950 border border-blue-900/60 rounded-xl p-4 space-y-3">
                  <div className="font-bold text-blue-300">Test Done!</div>
                  <div className="text-2xl font-bold">
                    Score: {score} / {testQuestions.length}
                  </div>
                  <button
                    type="button"
                    onClick={startTest}
                    className="bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-lg px-4 py-2 text-sm cursor-pointer"
                  >
                    Retake Test
                  </button>
                </div>
              ) : activeTestCard ? (
                <div className="bg-slate-950 border border-blue-900/60 rounded-xl p-4 space-y-3">
                  <div className="text-xs text-blue-400">
                    {activeTestCard.category} • Question {testIndex + 1} of {testQuestions.length}
                  </div>
                  <div className="font-semibold">{activeTestCard.question}</div>
                  <input
                    type="text"
                    placeholder="Type your answer..."
                    value={userAnswer}
                    onChange={(e) => setUserAnswer(e.target.value)}
                    className="w-full bg-slate-900 border border-blue-900/60 rounded-lg px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowTestAnswer((s) => !s)}
                    className="text-xs text-blue-300 underline cursor-pointer"
                  >
                    {showTestAnswer ? "Hide Answer" : "Check Answer"}
                  </button>
                  {showTestAnswer && (
                    <div className="text-sm text-emerald-300 bg-slate-900 p-2.5 rounded-lg">
                      Answer: {activeTestCard.answer}
                    </div>
                  )}
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => nextTestQuestion(false)}
                      className="flex-1 bg-slate-800 hover:bg-slate-700 rounded-lg py-2 text-xs font-semibold cursor-pointer"
                    >
                      Missed It
                    </button>
                    <button
                      type="button"
                      onClick={() => nextTestQuestion(true)}
                      className="flex-1 bg-blue-600 hover:bg-blue-500 text-white rounded-lg py-2 text-xs font-semibold cursor-pointer"
                    >
                      Got It Right
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-xs text-slate-400 bg-slate-950 border border-blue-950 rounded-xl p-4">
                  Pick a category and click <span className="text-blue-300 font-semibold">Generate Test</span> to start.
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}