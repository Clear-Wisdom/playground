import { GoogleGenAI } from '@google/genai';

const MODEL = 'gemini-3-flash-preview';
const apiKey = import.meta.env.VITE_GEMINI_API_KEY;

let client = null;

function getClient() {
  if (!apiKey) {
    throw new Error('VITE_GEMINI_API_KEY is not set. Create .env.local with VITE_GEMINI_API_KEY=your_key and restart the dev server.');
  }
  if (!client) client = new GoogleGenAI({ apiKey });
  return client;
}

// Shared Gemini helper. Existing callers can use plain text defaults, while
// chat.js passes responseMimeType/responseJsonSchema to force structured JSON.
export async function generate(systemInstruction, contents, options = {}) {
  const ai = getClient();
  const config = { systemInstruction };
  if (options.responseMimeType) config.responseMimeType = options.responseMimeType;
  if (options.responseJsonSchema) config.responseJsonSchema = options.responseJsonSchema;
  if (options.temperature !== undefined) config.temperature = options.temperature;

  const response = await ai.models.generateContent({
    model: MODEL,
    contents,
    config,
  });
  return response.text;
}

export const apiKeyConfigured = !!apiKey;
