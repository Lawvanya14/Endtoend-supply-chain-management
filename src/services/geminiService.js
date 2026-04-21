import { GoogleGenerativeAI } from "@google/generative-ai";
import { validateGeminiOutput } from "../utils/validateInvoice";

const geminiApiKey = import.meta.env.VITE_GEMINI_API_KEY;
const genAI = geminiApiKey ? new GoogleGenerativeAI(geminiApiKey) : null;

/* 🔹 MODEL */
function getModel() {
  if (!genAI) return null;

  return genAI.getGenerativeModel({
    model: "gemini-1.5-flash",
  });
}

/* 🔹 SAFE JSON EXTRACTOR (IMPROVED) */
function extractJson(text) {
  try {
    const fenced = text.match(/```json\s*([\s\S]*?)```/i);
    const raw = fenced?.[1] || text;

    return JSON.parse(raw);
  } catch (err) {
    console.error("JSON parse failed:", err);
    throw new Error("Invalid JSON from Gemini");
  }
}

/* 🔹 FALLBACK (VERY IMPORTANT) */
function createFallbackResponse(invoice) {
  return {
    ...invoice,
    poNumber: invoice.poNumber || "", // ✅ ensure included
    summary: `Invoice ${invoice.invoiceNumber} for ${invoice.supplierName} is ready for review.`,
  };
}

/* 🔹 MAIN FUNCTION */
export async function processInvoiceWithGemini(invoice) {
  const prepared = { ...invoice };
  const model = getModel();

  if (!prepared.poNumber?.trim()) {
    throw new Error("PO Number is required before AI processing.");
  }

  // 👉 If API not configured
  if (!model) {
    return createFallbackResponse(prepared);
  }

  const prompt = `
You are given structured invoice JSON.

STRICT RULES:
- Return ONLY valid JSON (no text, no explanation)
- Do NOT change numeric values
- Do NOT modify items
- Do NOT remove or add fields
- Only generate a short summary

Return EXACTLY this structure:
{
  "invoiceNumber": "string",
  "supplierName": "string",
  "supplierId": "string",
  "buyerName": "string",
  "poNumber": "string",
  "items": [
    { "name": "string", "quantity": 0, "price": 0, "total": 0 }
  ],
  "subtotal": 0,
  "cgst": 0,
  "sgst": 0,
  "total": 0,
  "summary": "string"
}

Invoice JSON:
${JSON.stringify(prepared, null, 2)}
`;

  try {
    const result = await model.generateContent(prompt);
    const responseText = await result.response.text();

    const parsed = extractJson(responseText);

    // 🔹 VALIDATE STRUCTURE
    const validation = validateGeminiOutput(parsed);
    if (!validation.valid) {
      throw new Error(validation.message);
    }

    // 🔹 STRICT VALUE CHECK (CRITICAL 🔥)
    const matches =
      parsed.invoiceNumber === prepared.invoiceNumber &&
      parsed.supplierName === prepared.supplierName &&
      parsed.supplierId === prepared.supplierId &&
      parsed.buyerName === prepared.buyerName &&
      parsed.poNumber === prepared.poNumber &&
      JSON.stringify(parsed.items) === JSON.stringify(prepared.items) &&
      parsed.subtotal === prepared.subtotal &&
      parsed.cgst === prepared.cgst &&
      parsed.sgst === prepared.sgst &&
      parsed.total === prepared.total;

    if (!matches) {
      throw new Error("Gemini modified validated invoice values");
    }

    return parsed;
  } catch (error) {
    console.error("Gemini processing failed:", error);

    // 👉 fallback always safe
    return createFallbackResponse(prepared);
  }
}
