# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Goal

Custom Alexa skill that replaces Alexa's default voice and responses with:
- **Claude (`claude-sonnet-4-6`)** — AI brain with per-session conversation history
- **Cartesia TTS (Cathy - Coworker, voice ID `e8e5fffb-252c-436d-b842-8879b84445b6`)** — voice output

Invocation: "Hey Alexa, open my assistant" → "tell me [question]" → Cathy answers via Claude.

## Architecture

```
User speaks → Alexa STT → POST /alexa
                              ├── Claude API (response text, session memory)
                              └── Cartesia API (text → MP3 at 64kbps/22050Hz)
                                        ↓
                              ffmpeg re-encode → MPEG v2, 22050Hz, 56kbps
                                        ↓
                              SSML <audio src="PUBLIC_BASE_URL/audio/file.mp3"/>
                                        ↓
                              Alexa plays Cathy's voice
```

## Project Structure

```
src/
  index.js                  # Express server — /alexa, /audio (static), /health
  skill.js                  # Alexa SDK SkillBuilder — wires all handlers
  handlers/
    queryHandler.js         # All intent handlers (see below)
  services/
    claude.js               # Anthropic client, session Map, askClaude(sessionId, msg)
    cartesia.js             # Cartesia TTS → ffmpeg re-encode → save to audio_cache/
audio_cache/                # Temp MP3s, auto-cleaned every 5 min (gitignored)
alexa-model/
  en-GB.json                # Interaction model for en-GB — paste into Alexa Dev Console JSON editor
  en-US.json                # Interaction model for en-US
```

## Handlers in queryHandler.js

| Handler | Trigger | Action |
|---------|---------|--------|
| `LaunchHandler` | "open my assistant" | Cathy says "I'm ready..." |
| `AskIntentHandler` | "tell me {query}" | Claude → Cathy speaks answer |
| `StopCancelHandler` | "stop" / "cancel" | Silent clean exit |
| `FallbackHandler` | Unmatched utterance | Cathy prompts correct usage |
| `SessionEndedHandler` | Session closed | Clears Claude session history |
| `ErrorHandler` | Any unhandled error | Cathy says "something went wrong" |

## Key Config (`.env`)

```
ANTHROPIC_API_KEY=sk-ant-api03-...
CARTESIA_API_KEY=sk_car_...
CARTESIA_VOICE_ID=e8e5fffb-252c-436d-b842-8879b84445b6
PUBLIC_BASE_URL=https://xxx.trycloudflare.com   # MUST be HTTPS, no trailing slash
PORT=3000
```

## Running Locally

```bash
npm install
node src/index.js                          # start server

# In a second terminal — get a public HTTPS URL:
cloudflared tunnel --url http://localhost:3000 --no-autoupdate
# Copy the https://xxx.trycloudflare.com URL → paste into .env PUBLIC_BASE_URL → restart server

tail -f /tmp/alexa-skill.log               # monitor live logs
```

**DO NOT use localtunnel** — it blocks non-browser POST requests with an HTML interstitial. Use `cloudflared` only.

**DO NOT use ngrok** without an account — it requires auth token.

## Audio Format — Critical

Alexa SSML `<audio>` tag requirements (from Amazon docs):
- MPEG version 2 (requires sample rate ≤ 24000 Hz)
- Bit rate: 48 kbps (docs say 48, but 56 kbps works in practice)
- Sample rate: 22050 Hz

Cartesia does not offer 48 kbps — nearest options are 32k and 64k, both rejected by Alexa.
**Solution**: Cartesia generates at 64kbps/22050Hz → ffmpeg re-encodes to 56kbps MPEG v2.

```js
// cartesia.js output_format:
{ container: 'mp3', sample_rate: 22050, bit_rate: 64000 }

// ffmpeg re-encode command:
ffmpeg -y -i tmp.mp3 -codec:a libmp3lame -ar 22050 -b:a 48000 -ac 1 out.mp3
// produces: MPEG v2, 56kbps, 22050Hz — Alexa accepts this
```

ffmpeg must be installed: `brew install ffmpeg`

## UK Locale Limitation

Device locale is `en-GB`. Amazon requires **carrier phrases** in all en-GB utterances — bare `{query}` alone is rejected. Users must say:
```
"tell me how are you"
"ask what is the weather"
"can you explain black holes"
```
FallbackIntent handler catches unmatched speech and reminds the user of this format.

## Alexa Developer Console Setup

1. developer.amazon.com → Create Skill → Custom → Provision your own
2. Invocation name: `my assistant`
3. JSON Editor → paste `alexa-model/en-GB.json` → Save → **Build Model**
4. Endpoint → HTTPS → `https://xxx.trycloudflare.com/alexa`
5. Certificate: **"My development endpoint is a sub-domain of a domain that has a wildcard certificate"**
6. Save Endpoints — no rebuild needed after endpoint changes

The skill is automatically available on all Alexa devices linked to the same Amazon developer account. Check: Alexa app → More → Skills & Games → Your Skills → Dev tab.
