import { Router } from 'express';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { authRequired } from '../middleware/auth.js';

const router = Router();
router.use(authRequired);

const MODEL_CANDIDATES = (
  process.env.GEMINI_MODEL ? [process.env.GEMINI_MODEL] : ['gemini-2.5-flash', 'gemini-2.0-flash-001', 'gemini-flash-latest']
);

async function generateReply(apiKey, userText, context) {
  const genAI = new GoogleGenerativeAI(apiKey);
  const system =
    'You are a helpful email assistant. Answer clearly and concisely. ' +
    'If the user asks for a reply draft, write the email body in plain text or short paragraphs, not HTML.';
  const ctx = context?.trim() ? `\n\nEmail the user is viewing:\n${context.trim()}` : '';
  const prompt = `${system}${ctx}\n\nUser message:\n${userText.trim()}`;

  let lastErr;
  for (const modelName of MODEL_CANDIDATES) {
    try {
      const model = genAI.getGenerativeModel({ model: modelName });
      const result = await model.generateContent(prompt);
      const text = result.response.text();
      if (text?.trim()) return text.trim();
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr || new Error('No model available');
}

router.post('/', async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ message: 'AI is not configured (missing GEMINI_API_KEY)' });
  }
  const { message, context } = req.body || {};
  if (!message?.trim()) {
    return res.status(400).json({ message: 'Message is required' });
  }
  try {
    const reply = await generateReply(apiKey, message, context);
    return res.json({ reply });
  } catch (e) {
    console.error('Gemini error:', e?.message || e);
    return res.status(502).json({ message: 'AI request failed. Try again in a moment.' });
  }
});

export default router;
