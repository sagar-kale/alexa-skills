require('dotenv').config();
const Anthropic = require('@anthropic-ai/sdk');

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// Per-session conversation history
const sessions = new Map();

const SYSTEM_PROMPT = `You are a smart, concise voice assistant accessed through Amazon Alexa.
Respond naturally as if speaking — no markdown, no bullet points, no lists.
Keep answers under 3 sentences unless detail is explicitly needed.
Be friendly, witty, and direct.`;

async function askClaude(sessionId, userMessage) {
  if (!sessions.has(sessionId)) {
    sessions.set(sessionId, []);
  }

  const history = sessions.get(sessionId);
  history.push({ role: 'user', content: userMessage });

  const response = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 512,
    system: SYSTEM_PROMPT,
    messages: history,
  });

  const reply = response.content[0].text;
  history.push({ role: 'assistant', content: reply });

  return reply;
}

function clearSession(sessionId) {
  sessions.delete(sessionId);
}

module.exports = { askClaude, clearSession };
