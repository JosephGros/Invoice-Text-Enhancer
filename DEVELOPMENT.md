# Development Guide

## Getting Started

### Prerequisites

- Node.js 18+
- OpenAI API key

### Installation

1. **Clone & Setup**

   ```bash
   cd Invoice-Text-Enhancer
   chmod +x setup.sh
   ./setup.sh
   ```

2. **Configure OpenAI**
   - Edit `backend/.env`
   - Add your `OPENAI_API_KEY`

3. **Start Development**
   ```bash
   npm run dev
   ```

## Project Architecture

### Backend (`/backend`)

- **Express.js** API server
- **TypeScript** for type safety
- **OpenAI** integration
- Handles: text cleaning, time estimation, prompt building, API calls

Key files:

- `src/server.ts` – Express app & routes
- `src/utils.ts` – Text processing functions
- `src/prompt.ts` – Prompt generation
- `src/types.ts` – TypeScript types

### Frontend (`/frontend`)

- **React 18** UI
- **TypeScript** components
- **Tailwind CSS** styling
- **Vite** build tool
- Settings persistence with localStorage

Key files:

- `src/App.tsx` – Main layout & navigation
- `src/components/SettingsPanel.tsx` – Configuration UI
- `src/components/InvoiceGenerator.tsx` – Text generation UI
- `src/types.ts` – Frontend types

## Available Scripts

### Root Level

- `npm run dev` – Start both backend & frontend
- `npm run build` – Build for production
- `npm run install-all` – Install all dependencies

### Backend

- `npm run dev -w backend` – Start backend dev server
- `npm run build -w backend` – Build backend
- `npm start -w backend` – Start production backend

### Frontend

- `npm run dev -w frontend` – Start frontend dev server
- `npm run build -w frontend` – Build frontend
- `npm run preview -w frontend` – Preview production build

## API Routes

```
POST /api/generate
  - Generate invoice text from notes
  - Body: { notes, settings }
  - Returns: { output, format, timeItems, duration }

GET /api/health
  - Health check
  - Returns: { status: 'ok' }
```

## Environment Variables

**Backend .env:**

```
OPENAI_API_KEY=sk-...      # Required
OPENAI_MODEL=gpt-4o-mini   # Optional (default: gpt-4o-mini)
PORT=3000                   # Optional (default: 3000)
```

## TypeScript

Both frontend and backend use TypeScript with strict mode enabled.

Run type checking:

```bash
# Frontend
cd frontend && npx tsc --noEmit

# Backend
cd backend && npx tsc --noEmit
```

## Troubleshooting

### CORS Errors

The backend enables CORS for localhost. If you get CORS errors:

- Ensure backend is running on `http://localhost:3000`
- Check backend is not on a different port

### API Not Found

- Verify backend is running (`npm run dev -w backend`)
- Check network tab in browser dev tools

### Build Errors

- Clear `node_modules` and reinstall: `rm -rf node_modules && npm install`
- Clear build cache: `rm -rf backend/dist frontend/dist`

## Useful Links

- [React Documentation](https://react.dev)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Tailwind CSS Docs](https://tailwindcss.com/docs)
- [Express.js Guide](https://expressjs.com/)
- [OpenAI API Docs](https://platform.openai.com/docs)

---

Happy coding! 🚀
