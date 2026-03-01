# Alexa + Claude + Cartesia

Custom Alexa skill powered by Claude AI with Cathy's voice (Cartesia TTS).

---

## Prerequisites

Install these before first run:

```bash
brew install ffmpeg cloudflared
npm install
```

Copy `.env.example` to `.env` and fill in your API keys:

```bash
cp .env.example .env
```

**Why ffmpeg?** Cartesia outputs MP3 at 64kbps, but Alexa's `<audio>` tag only accepts MPEG v2 at ≤24kHz. ffmpeg re-encodes each file to 56kbps/22050Hz MPEG v2 before Alexa plays it.

---

## Start the App Locally

**Every time you want to use the skill, run these steps in order.**

### Step 1 — Start the server

```bash
cd /Users/ocean-macbook/workspace/alexa-skills
node src/index.js
```

Keep this terminal open.

### Step 2 — Start the tunnel

Open a **second terminal**:

```bash
cloudflared tunnel --url http://localhost:3000 --no-autoupdate
```

Wait a few seconds. You'll see a line like:

```
Your quick Tunnel has been created! Visit it at:
https://some-random-words.trycloudflare.com
```

Copy that URL.

### Step 3 — Update .env

Open `.env` and replace `PUBLIC_BASE_URL`:

```
PUBLIC_BASE_URL=https://some-random-words.trycloudflare.com
```

### Step 4 — Restart the server

Go back to the first terminal, stop the server (`Ctrl+C`), and start it again:

```bash
node src/index.js
```

### Step 5 — Update Alexa Developer Console

> **This step is required every time the cloudflared URL changes.**

1. Go to [developer.amazon.com/alexa/console/ask](https://developer.amazon.com/alexa/console/ask)
2. Click your **My Assistant** skill
3. In the left sidebar click **Endpoint**
4. Update the **Default Region** URL to:
   ```
   https://some-random-words.trycloudflare.com/alexa
   ```
5. Click **Save Endpoints**

No need to rebuild the model — just save and you're live.

---

## Monitor Logs

```bash
tail -f /tmp/alexa-skill.log
```

Example output when working correctly:
```
← LaunchRequest  session=abc123
→ Audio: https://xxx.trycloudflare.com/audio/file.mp3
← AskIntent  session=abc123  query="tell me what is the capital of France"
← Claude reply: "The capital of France is Paris..."
→ Audio: https://xxx.trycloudflare.com/audio/file.mp3
← StopIntent — ending session
```

---

## How to Use

| Say | Result |
|-----|--------|
| "Alexa, open my assistant" | Cathy greets you |
| "tell me [anything]" | Claude answers in Cathy's voice |
| "ask [question]" | Same |
| "can you [question]" | Same |
| "Alexa, stop" | Exits cleanly |

> **Note:** You must include a carrier phrase (`tell me`, `ask`, `can you`, etc.) before your question. This is a UK Alexa requirement. Saying just "how are you" without a carrier phrase won't work.

---

## Troubleshooting

**"There was a problem with the requested skill's response"**
- Cloudflared URL changed — repeat Steps 2–5 above
- Check logs: `tail -f /tmp/alexa-skill.log`

**No request showing in logs**
- The endpoint in Alexa Developer Console is outdated — update it (Step 5)

**Server won't start**
```bash
pkill -f "node src/index.js"   # kill any existing process
node src/index.js
```
