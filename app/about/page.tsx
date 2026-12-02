"use client";

import React, { useState } from "react";
import Link from "next/link";

const STUDY_TIPS = [
  { id: "t1", text: "Calculate your needed final exam score before cramming so you know where to focus." },
  { id: "t2", text: "Run 25-minute focus sprints with your phone in another room." },
  { id: "t3", text: "Review tough concepts within 24 hours instead of waiting until test week." },
];

export default function AboutPage() {
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  function toggleTip(id: string) {
    setChecked((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100 p-6 md:p-10">
      <div className="max-w-4xl mx-auto space-y-8">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-5">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">About Scholar OS</h1>
            <p className="text-sm text-zinc-400">Built for high school & early college students</p>
          </div>
          <Link
            href="/"
            className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-xl px-4 py-2 text-sm font-medium"
          >
            ← Back to Dashboard
          </Link>
        </header>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-3">
            <h2 className="font-semibold text-lg">Why Scholar OS Exists</h2>
            <p className="text-sm text-zinc-300 leading-relaxed">
              Keeping track of grades, final exam targets, and study timers shouldn&apos;t take five different
              clunky tabs. Scholar OS puts your key numbers and focus sprints in one clean place.
            </p>
            <p className="text-xs text-zinc-400">
              Your class data saves automatically in your browser so it&apos;s ready the next time you open the app.
            </p>
          </div>

          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-3">
            <h2 className="font-semibold text-lg">Study Routine Checklist</h2>
            <div className="space-y-2">
              {STUDY_TIPS.map((tip) => (
                <button
                  key={tip.id}
                  type="button"
                  onClick={() => toggleTip(tip.id)}
                  className="w-full text-left flex items-start gap-3 bg-zinc-950 border border-zinc-800/80 rounded-xl p-3 text-sm cursor-pointer"
                >
                  <span className="font-mono text-emerald-400">
                    {checked[tip.id] ? "[x]" : "[ ]"}
                  </span>
                  <span className={checked[tip.id] ? "line-through text-zinc-500" : "text-zinc-200"}>
                    {tip.text}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
