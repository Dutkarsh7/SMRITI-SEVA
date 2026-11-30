# Smriti Sahyog (Namaste Elderly-Care Companion)

> **“Remember the feeling. Reconnect with the world.”**

Smriti Sahyog is an elderly-first, mobile-first memory, daily routine, and family companion built with **React, TypeScript, Vite, and Tailwind CSS**.

**100% Free & Open-Source Ready:** This application runs completely in the browser with **zero paid APIs, zero external AI keys, and zero backend servers required**.

---

## Features That Work Without Any API Keys

- **Built-in Browser Voice Companion + Automatic MediaRecorder Fallback**:
  - **Priority 1:** Tries browser `SpeechRecognition` / `webkitSpeechRecognition` (`en-IN` and `hi-IN`) with `continuous = true`, separate final & interim transcripts, and a 20-second maximum recording window.
  - **Priority 2–3:** If `SpeechRecognition` fails with `network`, `service-not-allowed`, or is unsupported in your browser, automatically switches to real microphone recording via `MediaRecorder` + `getUserMedia({ audio: true })` (and cleanly releases all mic tracks when stopped).
  - **Priority 4–5:** If an optional backend endpoint (`VITE_STT_ENDPOINT`) is configured, sends audio there securely; otherwise keeps the `<audio>` recording playable for verification, explains the status clearly, and opens the **"Type instead"** text input fallback.
  - Uses `window.speechSynthesis` for calm, adjustable-speed spoken responses (`Slow` / `Normal`).
- **Local Lightweight Intent Engine (`src/utils/smritiBrain.ts`)**:
  - Understands natural commands locally without cloud AI:
    - *"Hello"* / *"Namaste"*
    - *"What is today's date?"*
    - *"Remind me to take medicine"* (creates & saves reminders in `localStorage`)
    - *"Show my medicines"*
    - *"Call my family"*
    - *"Tell me a joke"*
    - *"I need help"*
    - *"Repeat your response"*
    - *"Stop speaking"*
    - Voice navigation (*"Open games"*, *"Open memories"*, *"Open my day"*, *"Open settings"*)
  - Structured with an optional adapter hook (`registerOptionalAiAdapter`) if you ever wish to connect a custom AI API later.
- **Elderly-Care & Accessibility First**:
  - Medicine & daily routine reminders stored persistently in `localStorage` (medications are never auto-confirmed unless explicitly marked done).
  - Direct clickable `tel:` telephone links for primary family contacts and emergency `112`.
  - Adjustable text size (`Standard`, `Large`, `Extra Large`), Light/Dark olive themes, High Contrast mode, Reduced Motion, and large touch-friendly pill controls.
  - Persistent conversation history (`Chats` tab) and **My Memory Box** with family photos, stories, voice prompts, and gentle Web Audio melodies.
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

## Privacy & Hackathon Compliance
- Zero API keys, tokens, or `.env` secrets are used or bundled in frontend code.
- Pre-loaded profiles, addresses, and phone numbers (`+91 90000 00001`–`00003`) are 100% fictional demonstration placeholders.
- All user data stays locally in the browser via `localStorage`.
