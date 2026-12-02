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

export default function ScholarOSPage() {
  const [courses, setCourses] = useState<Course[]>(DEFAULT_COURSES);
  const [name, setName] = useState("");
  const [currentGrade, setCurrentGrade] = useState("90");
  const [finalWeight, setFinalWeight] = useState("20");
  const [targetGrade, setTargetGrade] = useState("90");
  const [credits, setCredits] = useState("1");

  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("scholar_os_courses_v1");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) setCourses(parsed);
      } catch {
        // ignore invalid storage
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("scholar_os_courses_v1", JSON.stringify(courses));
  }, [courses]);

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

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100 p-6 md:p-10">
      <div className="max-w-4xl mx-auto space-y-8">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-5">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Scholar OS</h1>
            <p className="text-sm text-zinc-400">GPA & Final-Grade Calculator + Focus Timer</p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/about"
              className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-xl px-4 py-2 text-sm font-medium"
            >
              About & Tips
            </Link>
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2 text-right">
              <div className="text-xs text-zinc-400">Estimated GPA (4.0 scale)</div>
              <div className="text-2xl font-bold text-emerald-400">{gpa}</div>
            </div>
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
                        Current: {c.currentGrade}% • Final weight: {c.finalWeight}% • Goal: {c.targetGrade}%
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
      </div>
    </main>
  );
}