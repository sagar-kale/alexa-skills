require('dotenv').config();
const express = require('express');
const { ExpressAdapter } = require('ask-sdk-express-adapter');
const path = require('path');
const fs = require('fs');
const skill = require('./skill');

const app = express();
const PORT = process.env.PORT || 3000;

// Ensure audio cache dir exists
const AUDIO_DIR = path.join(__dirname, '../audio_cache');
if (!fs.existsSync(AUDIO_DIR)) fs.mkdirSync(AUDIO_DIR);

// Serve generated audio files to Alexa
app.use('/audio', express.static(AUDIO_DIR));

// Note: do NOT add express.json() before the adapter — it conflicts with ask-sdk-express-adapter

// Alexa skill endpoint
const adapter = new ExpressAdapter(skill, false, false);
app.post('/alexa', adapter.getRequestHandlers());

app.get('/health', (req, res) => res.json({ status: 'ok', voice: process.env.CARTESIA_VOICE_ID }));

app.listen(PORT, () => {
  console.log(`\nAlexa skill server running on port ${PORT}`);
  console.log(`Skill endpoint: POST http://localhost:${PORT}/alexa`);
  console.log(`Audio served at: ${process.env.PUBLIC_BASE_URL}/audio/`);
  console.log(`\nNext step: run "npx ngrok http ${PORT}" and update PUBLIC_BASE_URL in .env\n`);
});
