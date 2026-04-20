# Invoice Text Enhancer 📝✨

Transform your daily work notes into beautiful, professional invoice text with AI. A modern full-stack application built with React, TypeScript, and Express.

## Features

- 🎨 **Beautiful UI** – Clean, modern interface built with Tailwind CSS
- ⚙️ **Flexible Settings** – Customize language, writing style, format, and time estimation
- 🤖 **AI-Powered** – Uses OpenAI to enhance your work notes
- ⏱️ **Smart Time Estimation** – Automatically estimate time spent on tasks
- 📋 **Multiple Formats** – Generate output as bullet points, paragraphs, or structured JSON
- 💾 **Local Storage** – Your settings are saved automatically
- 🌍 **Multilingual** – Supports English and Swedish

## Tech Stack

- **Frontend**: React 18 + TypeScript + Tailwind CSS + Vite
- **Backend**: Express + TypeScript
- **API**: OpenAI GPT-4
- **Tools**: TypeScript, npm workspaces

## Prerequisites

- Node.js 18+ 
- npm or yarn
- OpenAI API key

## Quick Start

### 1. Setup environment

```bash
cp backend/.env.example backend/.env
# Edit backend/.env and add your OpenAI API key
```

### 2. Install dependencies

```bash
npm run install-all
```

### 3. Start development

```bash
npm run dev
```

This will start:
- **Backend**: http://localhost:3000
- **Frontend**: http://localhost:5173

## Usage

1. Open http://localhost:5173 in your browser
2. Configure your preferences in the **Settings** tab
3. Paste your work notes in the **Generate** tab
4. Click "Generate Invoice Text"
5. Copy the result

## Project Structure

```
Invoice-Text-Enhancer/
├── backend/              # Express + TypeScript API
│   ├── src/
│   │   ├── server.ts     # Express server
│   │   ├── types.ts      # Shared types
│   │   ├── utils.ts      # Text processing
│   │   └── prompt.ts     # AI prompt building
│   └── package.json
├── frontend/             # React + TypeScript UI
│   ├── src/
│   │   ├── App.tsx       # Main app
│   │   ├── components/   # React components
│   │   └── types.ts      # Shared types
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   └── package.json
└── package.json          # Root workspace
```

## Configuration

### Settings

| Setting | Options | Default |
|---------|---------|---------|
| Language | English, Swedish | English |
| Style | Short, Standard, Polished | Standard |
| Format | Bullets, Paragraph, JSON | Bullets |
| Alternatives | 1-5 | 3 |
| Time Estimation | On/Off | On |
| Total Hours | Any positive number | 8 |

## API Reference

### POST `/api/generate`

Generate invoice text from work notes.

```json
{
  "notes": "Fixed bug\nMet with team",
  "settings": {
    "language": "en",
    "style": "standard",
    "format": "bullets",
    "alts": 3,
    "estimateTime": true,
    "totalHours": 8
  }
}
```

### GET `/api/health`

Health check endpoint.

## Building for Production

```bash
npm run build
```

Outputs:
- `backend/dist/` – Compiled backend
- `frontend/dist/` – Built React app

## License

MIT

---

Built with ❤️ for freelancers and consultants
