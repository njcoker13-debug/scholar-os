import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

export async function POST(req: Request) {
  try {
    const { topic, grade, subject } = await req.json();

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { error: "Missing GEMINI_API_KEY in .env.local and Vercel." },
        { status: 500 }
      );
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    const prompt = `You are a ${grade} ${subject} teacher creating a practice test.
The student wants to study: "${topic}".
Generate 5 distinct, factual, clear test questions and concise, accurate answers covering different key concepts, laws, facts, or ideas the student should study about this topic.
Return ONLY a valid JSON array of objects with exact keys "question" and "answer". No markdown formatting, no backticks.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    const text = response.text || "[]";
    const questions = JSON.parse(text);

    return NextResponse.json({ questions });
  } catch (err) {
    console.error("AI generation error:", err);
    return NextResponse.json(
      { error: "Failed to generate questions." },
      { status: 500 }
    );
  }
}
