# ARIA — AI Assistant
### Built by Shubham Shukla

A fully free AI chatbot with voice input/output. No API keys. No monthly bills. Ever.

---

## Deploy to Vercel (Free)

### Method 1 — GitHub + Vercel (Recommended)

1. **Create a GitHub account** at github.com (free)
2. **Create a new repository** → click "New" → name it `aria-chatbot` → click "Create repository"
3. **Upload these files** to the repository:
   - Drag and drop all files from this folder into the GitHub repo
   - Click "Commit changes"
4. **Go to vercel.com** → sign up free with your GitHub account
5. Click **"Add New Project"** → select your `aria-chatbot` repository
6. Click **"Deploy"** — Vercel auto-detects Vite, no settings needed
7. ✅ Your chatbot is live at `https://aria-chatbot-xxxx.vercel.app`

---

### Method 2 — Vercel CLI

```bash
# Install Vercel CLI
npm install -g vercel

# Go into project folder
cd aria-chatbot

# Install dependencies
npm install

# Deploy
vercel

# Follow the prompts — done!
```

---

## Run Locally

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Open http://localhost:5173
```

---

## Project Structure

```
aria-chatbot/
├── index.html          # HTML entry point
├── package.json        # Dependencies
├── vite.config.js      # Vite build config
├── vercel.json         # Vercel deployment config
├── .gitignore          # Git ignore rules
└── src/
    ├── main.jsx        # React entry point
    └── App.jsx         # Main chatbot application
```

---

## Features

- 💬 Full AI conversation
- 🎤 Voice input (speak your message)
- 🔊 Voice output (ARIA speaks back)
- 📝 Markdown & code rendering
- 🔄 Regenerate responses
- 📤 Export conversation
- 💰 100% Free — no API key, no billing

---

Built with ❤️ by **Shubham Shukla**
