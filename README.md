# 🔥 LearnSphere AI
Personalized AI learning platform with a black-and-red theme and fire animations.

## Run it
1. Install **Node.js 18 or newer** from https://nodejs.org
2. Unzip this folder.
3. Windows: double-click `start.bat`. Mac/Linux: run `./start.sh` (or `node server.js`).
4. Open http://localhost:3000, sign up, and press **Try a sample** on the Materials page.

No `npm install` is needed.

## Features
- **Upload study materials:** PDF, DOCX, TXT, MD or pasted text, split into topics
- **Quizzes:** built from your material; weak topics get more questions
- **Adaptive plan:** weakest first, spaced reviews, updates after each quiz, reschedules missed days
- **Progress:** streak, accuracy, score chart, mastery per topic
- **AI tutor:** answers from your notes
- **Fire effects:** flames on hover, burst and embers on press (calmer if your system asks for reduced motion)

## Turning on real AI (optional)
Without a key, the app uses a built-in offline engine: quizzes are fill-in-the-blank and true/false
taken from your sentences, and the tutor quotes the matching parts of your notes. It does not
reason or explain. For that, add a paid Anthropic API key:

1. Get a key at https://console.anthropic.com
2. Copy `.env.example` to `.env`, set `ANTHROPIC_API_KEY=...`, restart.

In AI mode, parts of your study material and your tutor messages are sent to Anthropic.

## Files
    server.js        web server and API
    lib/nlp.js       offline quiz and search engine
    lib/plan.js      adaptive planner
    lib/ai.js        optional Claude integration
    public/          interface (fire.js = fire animation)
    data/db.json     your accounts and progress (created on first run)

## Test
    npm test

## Notes and limits
- Scanned (image-only) PDFs cannot be read.
- The offline engine works best with English text.
- Data is stored in a local file, which suits personal or small-group use. Before putting this on
  the public internet, add HTTPS, a real database and sign-up limits.
- PDF and DOCX reading uses pdf.js and mammoth (licences in `public/vendor`).
