#!/bin/bash

# Make setup script executable
chmod +x setup.sh

# Create a helpful summary
cat > MIGRATION_NOTES.md << 'EOF'
# Migration from CLI to Full-Stack

## What Changed

### Before (CLI-only)
- Single `index.mjs` file
- Terminal-based interface with prompts
- All logic in one file
- Settings saved to `~/.invoice-helper/config.json`
- Clipboard operations via system commands

### After (Full-Stack)
- **Backend**: Express API with TypeScript
- **Frontend**: React UI with Tailwind CSS
- **Settings**: Stored in browser localStorage
- **Architecture**: Clean separation of concerns

## Directory Structure

```
Invoice-Text-Enhancer/
├── backend/                    # Express API
│   ├── src/
│   │   ├── server.ts          # Express app & routes
│   │   ├── types.ts           # Shared TypeScript types
│   │   ├── utils.ts           # Text processing logic
│   │   └── prompt.ts          # Prompt generation
│   ├── package.json
│   ├── tsconfig.json
│   ├── .env                   # API keys (git ignored)
│   └── .env.example
│
├── frontend/                   # React UI
│   ├── src/
│   │   ├── App.tsx            # Main layout
│   │   ├── components/
│   │   │   ├── SettingsPanel.tsx
│   │   │   └── InvoiceGenerator.tsx
│   │   ├── types.ts           # Frontend types
│   │   ├── index.tsx          # React entry
│   │   └── index.css          # Tailwind
│   ├── index.html
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── tsconfig.json
│   └── package.json
│
├── package.json               # Root workspace (npm workspaces)
├── README.md                  # Main docs
├── DEVELOPMENT.md             # Dev guide
└── setup.sh                   # Setup script
```

## Key Improvements

1. **Type Safety**: Full TypeScript throughout
2. **Modern UI**: Beautiful React components with Tailwind
3. **Separation**: Clean backend/frontend architecture
4. **Easy Deployment**: Can deploy backend and frontend independently
5. **Development**: Hot reload on both sides with npm scripts

## The Old CLI

The original `index.mjs` has been preserved at `/src/index.mjs` if you need to reference it.

## Migration of Logic

All text processing functions have been moved to TypeScript:
- `cleanRawText()` → `backend/src/utils.ts`
- `dedupeLines()` → `backend/src/utils.ts`
- `estimateTaskTimes()` → `backend/src/utils.ts`
- `buildPrompt()` → `backend/src/prompt.ts`

The prompt building and OpenAI integration is now in the backend API.

## Configuration Changes

### Before
```bash
invoice-text --setup           # Terminal prompts
invoice-text --show-settings   # Show config
~/.invoice-helper/config.json  # Settings file
```

### After
```
Settings stored in browser localStorage
Accessible via UI Settings tab
No terminal needed
```

## Running Both Versions

You can still run the old CLI by:
```bash
node src/index.mjs
```

But the new full-stack app is recommended:
```bash
npm run dev
```

---

Questions? See [DEVELOPMENT.md](DEVELOPMENT.md)
EOF

echo "✅ Setup notes created in MIGRATION_NOTES.md"
