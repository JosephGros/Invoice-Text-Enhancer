import express, { Request, Response } from 'express';
import dotenv from 'dotenv';
import OpenAI from 'openai';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from './db';
import { requireAuth, AuthRequest } from './auth';
import {
  cleanRawText,
  dedupeLines,
  estimateTaskTimes,
  tryParseJson,
  renderTimeSummary,
} from './utils';
import { buildPrompt } from './prompt';
import { Settings, InvoiceResponse } from './types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const app = express();
const port = Number(process.env.PORT || 8787);

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// ─── Health ─────────────────────────────────────────────────────────────────
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

// ─── Auth ────────────────────────────────────────────────────────────────────
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

app.post('/api/auth/register', async (req: Request, res: Response) => {
  const { email, password } = req.body as { email: string; password: string };

  if (!email || !EMAIL_RE.test(email)) {
    return res.status(400).json({ error: 'Invalid email address' });
  }
  if (!password || password.length < 8) {
    return res
      .status(400)
      .json({ error: 'Password must be at least 8 characters' });
  }

  const existing = db
    .prepare('SELECT id FROM users WHERE email = ?')
    .get(email.toLowerCase());
  if (existing) {
    return res.status(409).json({ error: 'Email already registered' });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const result = db
    .prepare('INSERT INTO users (email, password_hash) VALUES (?, ?)')
    .run(email.toLowerCase(), passwordHash);

  const secret = process.env.JWT_SECRET!;
  const token = jwt.sign(
    { userId: result.lastInsertRowid, email: email.toLowerCase() },
    secret,
    { expiresIn: '7d' },
  );

  res.status(201).json({ token, email: email.toLowerCase() });
});

app.post('/api/auth/login', async (req: Request, res: Response) => {
  const { email, password } = req.body as { email: string; password: string };

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const user = db
    .prepare('SELECT * FROM users WHERE email = ?')
    .get(email.toLowerCase()) as
    | { id: number; email: string; password_hash: string }
    | undefined;

  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const secret = process.env.JWT_SECRET!;
  const token = jwt.sign({ userId: user.id, email: user.email }, secret, {
    expiresIn: '7d',
  });

  res.json({ token, email: user.email });
});

// ─── Account ─────────────────────────────────────────────────────────────────
app.get('/api/account', requireAuth, (req: AuthRequest, res: Response) => {
  const user = db
    .prepare('SELECT id, email, api_key, created_at FROM users WHERE id = ?')
    .get(req.user!.userId) as
    | { id: number; email: string; api_key: string | null; created_at: string }
    | undefined;

  if (!user) return res.status(404).json({ error: 'User not found' });

  res.json({
    id: user.id,
    email: user.email,
    hasApiKey: !!user.api_key,
    createdAt: user.created_at,
  });
});

app.patch(
  '/api/account/api-key',
  requireAuth,
  (req: AuthRequest, res: Response) => {
    const { apiKey } = req.body as { apiKey: string };
    if (!apiKey || !apiKey.trim()) {
      return res.status(400).json({ error: 'API key is required' });
    }

    db.prepare('UPDATE users SET api_key = ? WHERE id = ?').run(
      apiKey.trim(),
      req.user!.userId,
    );
    res.json({ success: true });
  },
);

app.patch(
  '/api/account/password',
  requireAuth,
  async (req: AuthRequest, res: Response) => {
    const { currentPassword, newPassword } = req.body as {
      currentPassword: string;
      newPassword: string;
    };

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Both passwords are required' });
    }
    if (newPassword.length < 8) {
      return res
        .status(400)
        .json({ error: 'New password must be at least 8 characters' });
    }

    const user = db
      .prepare('SELECT password_hash FROM users WHERE id = ?')
      .get(req.user!.userId) as { password_hash: string } | undefined;

    if (!user) return res.status(404).json({ error: 'User not found' });

    const valid = await bcrypt.compare(currentPassword, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }

    const newHash = await bcrypt.hash(newPassword, 12);
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(
      newHash,
      req.user!.userId,
    );
    res.json({ success: true });
  },
);

// ─── Notes ───────────────────────────────────────────────────────────────────
app.get('/api/notes', requireAuth, (req: AuthRequest, res: Response) => {
  const { date } = req.query as { date?: string };
  let notes;

  if (date) {
    notes = db
      .prepare(
        'SELECT * FROM notes WHERE user_id = ? AND date = ? ORDER BY created_at ASC',
      )
      .all(req.user!.userId, date);
  } else {
    notes = db
      .prepare(
        'SELECT * FROM notes WHERE user_id = ? ORDER BY date DESC, created_at ASC',
      )
      .all(req.user!.userId);
  }

  res.json(notes);
});

app.get('/api/notes/dates', requireAuth, (req: AuthRequest, res: Response) => {
  const dates = db
    .prepare(
      'SELECT DISTINCT date FROM notes WHERE user_id = ? ORDER BY date DESC',
    )
    .all(req.user!.userId) as { date: string }[];

  res.json(dates.map((r) => r.date));
});

app.post('/api/notes', requireAuth, (req: AuthRequest, res: Response) => {
  const { date, time, description } = req.body as {
    date: string;
    time: string;
    description: string;
  };

  if (!date || !description?.trim()) {
    return res.status(400).json({ error: 'Date and description are required' });
  }

  const result = db
    .prepare(
      'INSERT INTO notes (user_id, date, time, description) VALUES (?, ?, ?, ?)',
    )
    .run(req.user!.userId, date, time ?? '', description.trim());

  const note = db
    .prepare('SELECT * FROM notes WHERE id = ?')
    .get(result.lastInsertRowid);
  res.status(201).json(note);
});

app.patch('/api/notes/:id', requireAuth, (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { time, description } = req.body as {
    time?: string;
    description?: string;
  };

  const note = db
    .prepare('SELECT * FROM notes WHERE id = ? AND user_id = ?')
    .get(Number(id), req.user!.userId);
  if (!note) return res.status(404).json({ error: 'Note not found' });

  if (time !== undefined) {
    db.prepare('UPDATE notes SET time = ? WHERE id = ?').run(time, Number(id));
  }
  if (description !== undefined) {
    if (!description.trim()) {
      return res.status(400).json({ error: 'Description cannot be empty' });
    }
    db.prepare('UPDATE notes SET description = ? WHERE id = ?').run(
      description.trim(),
      Number(id),
    );
  }

  const updated = db
    .prepare('SELECT * FROM notes WHERE id = ?')
    .get(Number(id));
  res.json(updated);
});

app.delete('/api/notes/:id', requireAuth, (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const note = db
    .prepare('SELECT id FROM notes WHERE id = ? AND user_id = ?')
    .get(Number(id), req.user!.userId);
  if (!note) return res.status(404).json({ error: 'Note not found' });

  db.prepare('DELETE FROM notes WHERE id = ?').run(Number(id));
  res.json({ success: true });
});

// ─── Enhance ──────────────────────────────────────────────────────────────────
app.post(
  '/api/enhance',
  requireAuth,
  async (req: AuthRequest, res: Response) => {
    const { notes, settings } = req.body as {
      notes: string;
      settings: Settings;
    };

    if (!notes?.trim()) {
      return res.status(400).json({ error: 'No notes provided' });
    }

    // Get user's stored API key
    const user = db
      .prepare('SELECT api_key FROM users WHERE id = ?')
      .get(req.user!.userId) as { api_key: string | null } | undefined;

    const apiKey = user?.api_key;
    if (!apiKey) {
      return res
        .status(400)
        .json({ error: 'No API key configured. Add one in Account settings.' });
    }

    const MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';

    try {
      const cleaned = cleanRawText(notes);
      const uniqueLines = dedupeLines(cleaned);

      if (uniqueLines.length === 0) {
        return res
          .status(400)
          .json({ error: 'No usable notes found after cleaning' });
      }

      let timeItems: Array<{ task: string; minutes: number }> = [];
      if (settings.estimateTime) {
        timeItems = estimateTaskTimes(uniqueLines, settings.totalHours);
      }

      const cleanedNotes = uniqueLines.map((line) => `- ${line}`).join('\n');
      const prompt = buildPrompt({
        cleanedNotes,
        language: settings.language,
        style: settings.style,
        format: settings.format,
        alts: settings.alts,
        estimateTime: settings.estimateTime,
        timeItems,
      });

      const startTime = Date.now();
      const client = new OpenAI({ apiKey });
      const response = await client.chat.completions.create({
        model: MODEL,
        max_tokens: 2000,
        messages: [{ role: 'user', content: prompt }],
      });
      const duration = (Date.now() - startTime) / 1000;

      const output = response.choices[0]?.message?.content || '';
      if (!output) {
        return res.status(500).json({ error: 'No output from model' });
      }

      let finalOutput = output;
      if (settings.format === 'json') {
        const parsed = tryParseJson(output);
        if (!parsed) {
          return res
            .status(500)
            .json({ error: 'Model did not return valid JSON' });
        }
        finalOutput = JSON.stringify(parsed, null, 2);
      } else if (settings.estimateTime && timeItems.length > 0) {
        finalOutput += `\n\n${renderTimeSummary(timeItems, settings.language)}`;
      }

      const result: InvoiceResponse = {
        output: finalOutput,
        format: settings.format === 'json' ? 'json' : 'text',
        timeItems,
        duration,
      };

      res.json(result);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unknown error';
      res.status(500).json({ error: msg });
    }
  },
);

app.listen(port, () => {
  console.log(`NoteCraft server running on http://localhost:${port}`);
});
