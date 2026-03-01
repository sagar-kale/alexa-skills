require('dotenv').config();
const axios = require('axios');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { v4: uuidv4 } = require('uuid');

const AUDIO_DIR = path.join(__dirname, '../../audio_cache');

async function textToSpeech(text) {
  try {
    const response = await axios.post(
      'https://api.cartesia.ai/tts/bytes',
      {
        model_id: 'sonic-2',
        transcript: text,
        voice: {
          mode: 'id',
          id: process.env.CARTESIA_VOICE_ID,
        },
        output_format: {
          container: 'mp3',
          sample_rate: 22050,
          bit_rate: 64000,
        },
      },
      {
        headers: {
          'X-API-Key': process.env.CARTESIA_API_KEY,
          'Cartesia-Version': '2025-04-16',
          'Content-Type': 'application/json',
        },
        responseType: 'arraybuffer',
      }
    );

    const tmpFile = path.join(AUDIO_DIR, `tmp_${uuidv4()}.mp3`);
    const filename = `${uuidv4()}.mp3`;
    const filepath = path.join(AUDIO_DIR, filename);

    fs.writeFileSync(tmpFile, Buffer.from(response.data));
    execSync(`ffmpeg -y -i "${tmpFile}" -codec:a libmp3lame -ar 22050 -b:a 48000 -ac 1 "${filepath}" -loglevel error`);
    fs.unlinkSync(tmpFile);

    return filename;

  } catch (err) {
    if (err.response) {
      const body = Buffer.from(err.response.data).toString('utf8');
      console.error(`[Cartesia] ${err.response.status} — ${body}`);
    }
    throw err;
  }
}

// Clean up old audio files (older than 5 minutes)
function cleanupOldFiles() {
  const now = Date.now();
  const files = fs.readdirSync(AUDIO_DIR);
  for (const file of files) {
    const filepath = path.join(AUDIO_DIR, file);
    const stat = fs.statSync(filepath);
    if (now - stat.mtimeMs > 5 * 60 * 1000) {
      fs.unlinkSync(filepath);
    }
  }
}

setInterval(cleanupOldFiles, 60 * 1000);

module.exports = { textToSpeech };
