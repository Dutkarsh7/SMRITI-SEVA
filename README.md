# Smriti Sahyog (Namaste Elderly-Care Companion)

> **“Remember the feeling. Reconnect with the world.”**

Smriti Sahyog is an elderly-first, mobile-first memory, daily routine, and family companion built with **React, TypeScript, Vite, and Tailwind CSS**.

**100% Free & Open-Source Ready:** This application runs completely in the browser with **zero paid APIs, zero external AI keys, and zero backend servers required**.

---

## Features That Work Without Any API Keys

- **Two-Way Hands-Free Voice Companion (Web Speech API)**:
  - Tap **Start Conversation** once to enter continuous two-way conversation mode (`IDLE → LISTENING → PROCESSING → SPEAKING → LISTENING`): Smriti verifies microphone permission, listens via browser `SpeechRecognition` / `webkitSpeechRecognition` (`en-IN` with automatic `en-US` fallback if unsupported, plus `hi-IN`), settles complete sentences automatically, speaks her calm reply via `window.speechSynthesis`, and resumes listening after a `350ms` echo-guard delay until you say *"Stop listening"*, *"Goodbye"*, or press **End Conversation** / **Pause**.
  - **Honest Failure Handling (No Fake Transcription):** Built-in browser `SpeechRecognition` requires a Chromium-based browser (Chrome or Edge) over **HTTPS** or **http://localhost** with an active network connection to browser speech servers. If speech recognition fails (`network`, `service-not-allowed`, `not-allowed`, `audio-capture`, or unsupported browser), Smriti displays a clear error (**Speech-to-text unavailable**), offers a **Retry Voice** button, and opens the **"Type instead"** text input. `MediaRecorder` is never disguised as `"Listening"` for conversation — it is used only if an explicit optional `VITE_STT_ENDPOINT` transcription backend is configured, or as a clearly labeled **Test Mic Audio Only (No Speech-to-Text)** diagnostic check.
  - Uses `window.speechSynthesis` for calm, adjustable-speed spoken responses (`Slow` / `Normal`), automatically choosing Hindi (`hi-IN`) or Indian English (`en-IN`) based on reply language.
- **Local Contextual Conversational Engine (`src/utils/smritiBrain.ts`)**:
  - Understands English, Hindi, and Hinglish naturally locally without cloud AI, including contextual follow-ups (*"Hello Smriti"* → *"How are you feeling?"* → *"I am fine"*), reassuring orientation (*"Mujhe yaad nahi aa raha main ghar kaise jaun"*), honest uncertainty without inventing unstored facts (*"Mera beta kab aayega?"*, *"Weather"*), and voice commands:
    - *"Hello"* / *"Namaste"* / *"How are you?"* / *"What are you doing?"*
    - *"I am feeling lonely"* / *"I am feeling very happy today"*
    - *"What is today's date?"*
    - *"Remind me to take my medicine at 8 PM"* (creates & saves reminders in `localStorage`)
    - *"Show my medicines"*
    - *"Call my family"*
    - *"Tell me a joke"*
    - *"I need help"*
    - *"Repeat"* / *"Stop speaking"* / *"Stop listening"* / *"Goodbye"*
    - Voice navigation (*"Open games"*, *"Open memories"*, *"Open my day"*, *"Open settings"*)
  - Structured with an optional adapter hook (`registerOptionalAiAdapter`) if you ever wish to connect a custom AI API later.
- **Elderly-Care, Family Voice Notes & Accessibility First**:
  - Medicine & daily routine reminders stored persistently in `localStorage` (medications are never auto-confirmed unless explicitly marked done).
  - Direct clickable `tel:` telephone links for primary family contacts and emergency `112`.
  - Adjustable text size (`Standard`, `Large`, `Extra Large`), Light/Dark olive themes, High Contrast mode, Reduced Motion, and large touch-friendly pill controls.
  - Persistent conversation history (`Chats` tab) and **My Memory Box** with family photos, stories, **caregiver-recorded/uploaded family audio voice notes**, voice prompts, and gentle Web Audio melodies.
  - **7 Non-Punitive Memory & Joy Games** (Memory Match, Find the Object, Routine Sequencing, Odd One Out, Familiar Faces, Music & Memories, Story Recall).
  - **Caregiver Workspace & Companion Mode** with QR pairing codes (generated locally via `qrcode-generator`).

---

## Quick Start (Local Development)

### Prerequisites
- **Node.js** v18+ and **npm** v9+

### Installation & Run
```bash
# 1. Clone the repository
git clone <your-public-repo-url>
cd smriti-sahyog

# 2. Install dependencies (no .env or API keys needed)
npm install

# 3. Start the local development server
npm run dev
```

### Production Build & Preview
```bash
npm run build
npm run preview
```

> **Note on Browser Voice Recognition:** Browser `SpeechRecognition` requires a Chromium-based browser (Google Chrome or Microsoft Edge) served over **HTTPS** (or `localhost`). On browsers without `SpeechRecognition` support (such as Firefox), the app clearly notifies the user and opens the text fallback seamlessly.

---

## Run with Docker (One Command — Recommended for Submission Review)

This repository includes a multi-stage `Dockerfile`, `docker-compose.yml`, `nginx.conf` (configured with SPA `try_files` fallback so refreshes do not return `404`), and `.dockerignore`. Zero `.env` files or API keys are needed.

### Prerequisites
- **Docker** and **Docker Compose**

### Start the Application
```bash
docker compose up --build
```

Then open **http://localhost:8080** in Google Chrome or Microsoft Edge (`localhost` counts as a secure browser origin, so microphone capture, `SpeechRecognition`, `MediaRecorder`, and `speechSynthesis` work without HTTPS setup).

> If port `8080` is already in use on your machine, you can override it without editing files: `PORT=8081 docker compose up --build` (PowerShell: `$env:PORT=8081; docker compose up --build`).

### Stop the Container
```bash
docker compose down
```

---

## Public Deployment Instructions

Because this is a pure static Vite + React app (`base: './'` in `vite.config.ts`) with no server secrets, it deploys in minutes on any HTTPS static host:

### Option 1: Deploy to Vercel (Recommended)
1. Push your repository publicly to GitHub.
2. Go to [vercel.com](https://vercel.com) → **Add New Project** → import your GitHub repository.
3. Keep default Vite settings:
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Leave Environment Variables empty and click **Deploy**. Your HTTPS site is live!

### Option 2: Deploy to Netlify
1. Push your repository publicly to GitHub.
2. Go to [app.netlify.com](https://app.netlify.com) → **Add new site** → **Import an existing project**.
3. Set:
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
4. Click **Deploy site**.

### Option 3: Deploy to GitHub Pages
1. Run `npm run build` to generate the `dist/` folder.
2. Publish the `dist/` directory to your `gh-pages` branch (e.g., via `npx gh-pages -d dist` or GitHub Actions).
3. Enable GitHub Pages under **Settings → Pages** in your public repository.

---

## Future Roadmap

- **Gemini API Integration (Planned):** In future versions, we plan to integrate the **Gemini API** (via a secure server-side backend / `registerOptionalAiAdapter` in `src/utils/smritiBrain.ts`, keeping the current zero-API-key local mode as default) for enhanced **text & speech recognition** understanding and warmer, more natural **humanoid conversational responses**.

---

## Privacy & Hackathon Compliance
- Zero API keys, tokens, or `.env` secrets are used or bundled in frontend code.
- Pre-loaded profiles, addresses, and phone numbers (`+91 90000 00001`–`00003`) are 100% fictional demonstration placeholders.
- All user data stays locally in the browser via `localStorage`.
