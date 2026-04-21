import { GoogleGenerativeAI } from "@google/generative-ai";

const geminiApiKey = import.meta.env.VITE_GEMINI_API_KEY;
const genAI = geminiApiKey ? new GoogleGenerativeAI(geminiApiKey) : null;

function getGeminiModel() {
  if (!genAI) {
    return null;
  }

  return genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
}

export async function validateDocument(data) {
  const model = getGeminiModel();

  if (!model) {
    return "ERROR";
  }

  try {
    const prompt = `
You are a strict document validator.

Check this supplier document:

Document Type: ${data.document_type}
Document Number: ${data.document_number}

Rules:
- If format looks valid, return ONLY: VALID
- If suspicious or wrong, return ONLY: INVALID
- Do not explain anything
    `;

    const result = await model.generateContent(prompt);
    const raw = await result.response.text();
    const cleaned = raw.trim().toUpperCase();

    if (cleaned.includes("INVALID")) return "INVALID";
    if (cleaned.includes("VALID")) return "VALID";

    return "ERROR";
  } catch (err) {
    console.error("AI Error:", err);
    return "ERROR";
  }
}
