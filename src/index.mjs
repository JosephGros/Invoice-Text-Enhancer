#!/usr/bin/env node

import fs from 'fs';
import os from 'os';
import path from 'path';
import process from 'process';
import readline from 'readline';
import { execSync } from 'child_process';
import dotenv from 'dotenv';
import OpenAI from 'openai';
import { select, input, confirm } from '@inquirer/prompts';

const scriptDir = path.dirname(new URL(import.meta.url).pathname);
dotenv.config({ path: path.join(scriptDir, '..', '.env') });

const MODEL = process.env.OPENAI_MODEL || 'gpt-5-mini';

const DEFAULTS = {
  language: 'en',
  style: 'standard',
  format: 'paragraph',
  alts: 1,
  clipboard: false,
  estimateTime: false,
  totalHours: null,
  file: null,
  help: false,
  setup: false,
  showSettings: false,
  resetSettings: false,
};

const CONFIG_DIR = path.join(os.homedir(), '.invoice-helper');
const CONFIG_PATH = path.join(CONFIG_DIR, 'config.json');

function ensureConfigDir() {
  if (!fs.existsSync(CONFIG_DIR)) {
    fs.mkdirSync(CONFIG_DIR, { recursive: true });
  }
}

function loadConfig() {
  try {
    if (!fs.existsSync(CONFIG_PATH)) {
      return null;
    }

    const raw = fs.readFileSync(CONFIG_PATH, 'utf8');
    return JSON.parse(raw);
  } catch (error) {
    console.warn('⚠️ Could not read saved settings. Using defaults.');
    return null;
  }
}

function saveConfig(config) {
  ensureConfigDir();
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2), 'utf8');
}

function resetConfig() {
  if (fs.existsSync(CONFIG_PATH)) {
    fs.unlinkSync(CONFIG_PATH);
  }
}

function parseArgs(argv) {
  const args = { ...DEFAULTS };
  const explicit = new Set();

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];

    switch (arg) {
      case '--language':
      case '-l':
        args.language = argv[++i] || args.language;
        explicit.add('language');
        break;
      case '--style':
      case '-s':
        args.style = argv[++i] || args.style;
        explicit.add('style');
        break;
      case '--format':
      case '-f':
        args.format = argv[++i] || args.format;
        explicit.add('format');
        break;
      case '--alts':
      case '-a':
        args.alts = Number(argv[++i] || 1);
        explicit.add('alts');
        break;
      case '--clipboard':
      case '-c':
        args.clipboard = true;
        explicit.add('clipboard');
        break;
      case '--estimate-time':
      case '-t':
        args.estimateTime = true;
        explicit.add('estimateTime');
        break;
      case '--total-hours':
        args.totalHours = Number(argv[++i]);
        explicit.add('totalHours');
        break;
      case '--file':
        args.file = argv[++i] || null;
        explicit.add('file');
        break;
      case '--setup':
        args.setup = true;
        explicit.add('setup');
        break;
      case '--show-settings':
        args.showSettings = true;
        explicit.add('showSettings');
        break;
      case '--reset-settings':
        args.resetSettings = true;
        explicit.add('resetSettings');
        break;
      case '--help':
      case '-h':
        args.help = true;
        explicit.add('help');
        break;
      default:
        break;
    }
  }

  validateArgs(args);
  return { args, explicit };
}

function validateArgs(args) {
  if (!['sv', 'en'].includes(args.language)) {
    throw new Error("Invalid --language. Use 'sv' or 'en'.");
  }

  if (!['short', 'standard', 'polished'].includes(args.style)) {
    throw new Error("Invalid --style. Use 'short', 'standard', or 'polished'.");
  }

  if (!['paragraph', 'bullets', 'json'].includes(args.format)) {
    throw new Error("Invalid --format. Use 'paragraph', 'bullets', or 'json'.");
  }

  if (!Number.isInteger(args.alts) || args.alts < 1 || args.alts > 5) {
    throw new Error('Invalid --alts. Use a number between 1 and 5.');
  }

  if (
    args.totalHours !== null &&
    (Number.isNaN(args.totalHours) || args.totalHours <= 0)
  ) {
    throw new Error('Invalid --total-hours. Use a number greater than 0.');
  }
}

function mergeSettings(defaults, savedConfig, cliArgs, explicit) {
  const merged = { ...defaults };

  if (savedConfig) {
    for (const [key, value] of Object.entries(savedConfig)) {
      if (value !== undefined) {
        merged[key] = value;
      }
    }
  }

  for (const key of explicit) {
    merged[key] = cliArgs[key];
  }

  return merged;
}

function printHelp() {
  console.log(`
Invoice Helper

Usage:
  invoice-text [options]

Main commands:
  invoice-text
  invoice-text --setup
  invoice-text --show-settings
  invoice-text --reset-settings

Options:
  --language, -l       sv | en
  --style, -s          short | standard | polished
  --format, -f         paragraph | bullets | json
  --alts, -a           number of alternatives (1-5)
  --clipboard, -c      copy final result to clipboard
  --estimate-time, -t  estimate time spent per task
  --total-hours        distribute time to total hours, e.g. 8
  --file               read notes from file
  --setup              run first-time setup
  --show-settings      show saved settings
  --reset-settings     remove saved settings
  --help, -h           show help

Examples:
  invoice-text
  invoice-text --setup
  invoice-text --show-settings
  invoice-text --language sv --style standard --format bullets
`);
}

function normalizeLine(line) {
  return line.replace(/\s+/g, ' ').replace(/[–—]/g, '-').trim().toLowerCase();
}

function cleanRawText(rawText) {
  return rawText
    .replace(/\r\n/g, '\n')
    .replace(/\t/g, ' ')
    .replace(/[ ]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function dedupeLines(rawText) {
  const lines = rawText
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  const seen = new Set();
  const unique = [];

  for (const line of lines) {
    const normalized = normalizeLine(line);
    if (!seen.has(normalized)) {
      seen.add(normalized);
      unique.push(line);
    }
  }

  return unique;
}

function parseExplicitDurationMinutes(line) {
  const patterns = [
    /\[(\d+(?:[.,]\d+)?)\s*h\]/i,
    /\((\d+(?:[.,]\d+)?)\s*h\)/i,
    /(^|\s)(\d+(?:[.,]\d+)?)\s*h(\s|$)/i,
    /\[(\d+)\s*m\]/i,
    /\((\d+)\s*m\)/i,
    /(^|\s)(\d+)\s*m(in)?(\s|$)/i,
  ];

  for (const pattern of patterns) {
    const match = line.match(pattern);
    if (match) {
      const raw = match[1] || match[2];
      const value = Number(String(raw).replace(',', '.'));
      if (pattern.source.includes('h')) {
        return Math.round(value * 60);
      }
      return Math.round(value);
    }
  }

  return null;
}

function stripExplicitDuration(line) {
  return line
    .replace(/\[\d+(?:[.,]\d+)?\s*h\]/gi, '')
    .replace(/\(\d+(?:[.,]\d+)?\s*h\)/gi, '')
    .replace(/(^|\s)\d+(?:[.,]\d+)?\s*h(\s|$)/gi, ' ')
    .replace(/\[\d+\s*m\]/gi, '')
    .replace(/\(\d+\s*m\)/gi, '')
    .replace(/(^|\s)\d+\s*m(in)?(\s|$)/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^[-•*]\s*/, '');
}

function heuristicMinutes(line) {
  const lower = line.toLowerCase();

  if (
    lower.includes('möte') ||
    lower.includes('meeting') ||
    lower.includes('diskussion') ||
    lower.includes('discussion')
  ) {
    return 60;
  }

  if (lower.includes('hela dagen') || lower.includes('whole day')) {
    return 360;
  }

  if (
    lower.includes('fortsatt') ||
    lower.includes('continued') ||
    lower.includes('mappning') ||
    lower.includes('mapping')
  ) {
    return 180;
  }

  if (
    lower.includes('fixat') ||
    lower.includes('lagt till') ||
    lower.includes('implemented') ||
    lower.includes('improved') ||
    lower.includes('updated') ||
    lower.includes('jobbat med')
  ) {
    return 120;
  }

  return 90;
}

function minutesToHoursString(minutes, language = 'en') {
  const hours = minutes / 60;
  const rounded = Math.round(hours * 10) / 10;

  if (language === 'sv') {
    return `${String(rounded).replace('.', ',')} h`;
  }

  return `${rounded} h`;
}

function estimateTaskTimes(lines, totalHours = null) {
  const items = lines.map((line) => {
    const explicit = parseExplicitDurationMinutes(line);
    const cleaned = stripExplicitDuration(line);

    return {
      original: line,
      cleaned,
      explicitMinutes: explicit,
      estimatedMinutes: explicit ?? heuristicMinutes(cleaned),
    };
  });

  if (totalHours !== null) {
    const totalTargetMinutes = Math.round(totalHours * 60);
    const fixedMinutes = items
      .filter((x) => x.explicitMinutes !== null)
      .reduce((sum, x) => sum + x.explicitMinutes, 0);

    const flexItems = items.filter((x) => x.explicitMinutes === null);
    const flexCurrentMinutes = flexItems.reduce(
      (sum, x) => sum + x.estimatedMinutes,
      0,
    );
    const remainingMinutes = Math.max(totalTargetMinutes - fixedMinutes, 0);

    if (flexItems.length > 0) {
      for (const item of flexItems) {
        if (flexCurrentMinutes > 0) {
          item.estimatedMinutes = Math.max(
            15,
            Math.round(
              (item.estimatedMinutes / flexCurrentMinutes) * remainingMinutes,
            ),
          );
        } else {
          item.estimatedMinutes = Math.max(
            15,
            Math.round(remainingMinutes / flexItems.length),
          );
        }
      }
    }
  }

  return items.map((item) => ({
    task: item.cleaned,
    minutes: item.estimatedMinutes,
  }));
}

function readFileInput(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`File not found: ${filePath}`);
  }

  return fs.readFileSync(filePath, 'utf8');
}

async function readMultilineInput() {
  return new Promise((resolve) => {
    console.log('\n📄 Invoice Helper\n');
    console.log(
      'This tool converts your work notes into invoice-ready text.\n',
    );
    console.log('👉 What to do:');
    console.log('1. Paste what you worked on');
    console.log('2. Press ENTER on an empty line\n');
    console.log('⚠️ Important:');
    console.log('- Only paste your work notes');
    console.log('- Do NOT include commands or settings in the text\n');
    console.log('💡 Example:');
    console.log('Worked on product publishing in Dabas');
    console.log('Fixed deposit (pant) handling');
    console.log('Meeting with team\n');

    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    const lines = [];

    rl.on('line', (line) => {
      if (line.trim() === '') {
        rl.close();
      } else {
        lines.push(line);
      }
    });

    rl.on('close', () => {
      resolve(lines.join('\n'));
    });
  });
}

function askQuestion(rl, question) {
  return new Promise((resolve) => {
    rl.question(question, (answer) => resolve(answer.trim()));
  });
}

async function runSetup() {
  console.log('\n⚙️ Invoice Helper Setup\n');

  const language = await select({
    message: 'Choose language',
    choices: [
      {
        name: 'English (recommended)',
        value: 'en',
        description: 'Invoice text in English',
      },
      { name: 'Swedish', value: 'sv', description: 'Invoice text in Swedish' },
    ],
  });

  const style = await select({
    message: 'Choose writing style',
    choices: [
      {
        name: 'Standard (recommended)',
        value: 'standard',
        description:
          'Balanced and clear\nExample: Improved product handling and resolved issues to ensure stable functionality.',
      },
      {
        name: 'Short',
        value: 'short',
        description:
          'Very brief\nExample: Improved product handling and fixed issues.',
      },
      {
        name: 'Polished',
        value: 'polished',
        description:
          'More professional / consultant tone\nExample: Enhanced product management processes and resolved issues to improve overall system reliability.',
      },
    ],
  });

  const format = await select({
    message: 'Choose output format',
    choices: [
      {
        name: 'Bullets (recommended)',
        value: 'bullets',
        description:
          'List format\nExample:\n- Improved product handling\n- Fixed deposit logic\n- Team meeting',
      },
      {
        name: 'Paragraph',
        value: 'paragraph',
        description:
          'Full sentence\nExample: Improved product handling, fixed deposit logic, and participated in team discussions.',
      },
      {
        name: 'JSON',
        value: 'json',
        description:
          'Structured data (advanced use)\nExample: { description: ..., hours: ... }',
      },
    ],
  });

  const alts = await select({
    message: 'How many alternatives do you want?',
    choices: [
      { name: '1 (simple)', value: 1 },
      { name: '2', value: 2 },
      { name: '3 (recommended)', value: 3 },
    ],
  });

  const estimateTime = await confirm({
    message: 'Estimate time spent automatically?',
    default: true,
  });

  let totalHours = null;

  if (estimateTime) {
    const useTotal = await confirm({
      message: 'Distribute work across a full day (e.g. 8 hours)?',
      default: true,
    });

    if (useTotal) {
      totalHours = await input({
        message: 'Enter total hours (e.g. 8)',
        default: '8',
        validate: (value) =>
          !isNaN(Number(value)) && Number(value) > 0
            ? true
            : 'Enter a valid number',
      });

      totalHours = Number(totalHours);
    }
  }

  const clipboard = await confirm({
    message: 'Automatically copy result to clipboard?',
    default: true,
  });

  const config = {
    language,
    style,
    format,
    alts,
    estimateTime,
    totalHours,
    clipboard,
  };

  saveConfig(config);

  console.log('\n✅ Setup complete!');
  console.log('Next time just run: invoice-text\n');
}

function formatSettingsForDisplay(settings) {
  return [
    `- Language: ${settings.language}`,
    `- Style: ${settings.style}`,
    `- Format: ${settings.format}`,
    `- Alternatives: ${settings.alts}`,
    `- Estimate time: ${settings.estimateTime ? 'on' : 'off'}`,
    `- Total hours: ${settings.totalHours ?? 'not set'}`,
    `- Clipboard copy: ${settings.clipboard ? 'on' : 'off'}`,
  ].join('\n');
}

function buildPrompt({
  cleanedNotes,
  language,
  style,
  format,
  alts,
  estimateTime,
  timeItems,
}) {
  const outputLanguage = language === 'sv' ? 'Swedish' : 'English';

  const styleDescription = {
    short: 'very concise, compact, invoice-friendly',
    standard: 'clear, professional, balanced, invoice-ready',
    polished: 'more polished, client-facing, professional, but still honest',
  }[style];

  const formatDescription = {
    paragraph: 'Write as one concise paragraph per alternative.',
    bullets: 'Write as clean bullet points per alternative.',
    json: 'Return valid JSON only.',
  }[format];

  let timeContext = '';
  if (estimateTime && Array.isArray(timeItems) && timeItems.length > 0) {
    const renderedTimeItems = timeItems
      .map((item) => `- ${item.task} => ${item.minutes} minutes`)
      .join('\n');

    timeContext = `
Time estimates to respect and reflect:
${renderedTimeItems}
`;
  }

  if (format === 'json') {
    return `
You rewrite internal work notes into polished invoice text.

Important rules:
- Output language: ${outputLanguage}
- Style: ${styleDescription}
- Reduce technical jargon when possible
- Keep it truthful
- Do not invent work
- Do not exaggerate
- Remove repetition
- Remove irrelevant personal details
- Make it suitable for customer invoice descriptions
- Focus on value, purpose, clarity, and customer-friendly phrasing
- Group related work where appropriate
- If time estimates are provided, include them in a structured way

Return ONLY valid JSON in this exact shape:
{
  "alternatives": [
    {
      "title": "Alternative 1",
      "text": "Final invoice text here",
      "items": [
        {
          "description": "Task description",
          "estimated_hours": 1.5
        }
      ]
    }
  ]
}

${timeContext}

Raw notes:
${cleanedNotes}
`;
  }

  return `
You rewrite internal work notes into polished invoice text.

Rules:
- Output language: ${outputLanguage}
- Style: ${styleDescription}
- ${formatDescription}
- Rewrite for customer-facing invoice use
- Make the text professional, clear, and less technical
- Keep it honest and accurate
- Do not invent work not mentioned
- Do not exaggerate impact
- Remove duplicate or repeated notes
- Remove irrelevant personal details
- Prefer non-technical wording unless needed for clarity
- Focus on outcome, purpose, and business value
- Combine related tasks naturally

${
  estimateTime
    ? `
- Also reflect approximate time spent per task when appropriate
- Use the provided time estimates as guidance
`
    : ''
}

Return ${alts} alternative(s).
Label them clearly as:
Alternative 1
Alternative 2
...

${timeContext}

Raw notes:
${cleanedNotes}
`;
}

function tryParseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function copyToClipboard(text) {
  try {
    if (process.platform === 'darwin') {
      execSync('pbcopy', { input: text });
      return true;
    }

    if (process.platform === 'win32') {
      execSync('clip', { input: text });
      return true;
    }

    execSync('xclip -selection clipboard', { input: text });
    return true;
  } catch {
    try {
      execSync('xsel --clipboard --input', { input: text });
      return true;
    } catch {
      return false;
    }
  }
}

async function generateInvoiceText(prompt) {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    throw new Error('Missing OPENAI_API_KEY in .env');
  }

  const client = new OpenAI({ apiKey });

  const response = await client.responses.create({
    model: MODEL,
    input: prompt,
  });

  return response.output_text?.trim() || '';
}

function renderTimeSummary(timeItems, language) {
  const heading = language === 'sv' ? 'Tidsfördelning' : 'Time allocation';

  const rows = timeItems.map((item) => {
    return `- ${item.task}: ${minutesToHoursString(item.minutes, language)}`;
  });

  return `${heading}:\n${rows.join('\n')}`;
}

async function main() {
  try {
    const { args: cliArgs, explicit } = parseArgs(process.argv.slice(2));

    if (cliArgs.help) {
      printHelp();
      process.exit(0);
    }

    if (cliArgs.resetSettings) {
      resetConfig();
      console.log('✅ Saved settings removed.');
      process.exit(0);
    }

    if (cliArgs.setup) {
      await runSetup();
      process.exit(0);
    }

    const savedConfig = loadConfig();
    const settings = mergeSettings(DEFAULTS, savedConfig, cliArgs, explicit);
    validateArgs(settings);

    if (cliArgs.showSettings) {
      console.log('\n⚙️ Current settings\n');
      console.log(formatSettingsForDisplay(settings));
      console.log('');
      process.exit(0);
    }

    if (savedConfig) {
      console.log('\n⚙️ Active settings\n');
      console.log(formatSettingsForDisplay(settings));
      console.log('');
    }

    const rawInput = settings.file
      ? readFileInput(settings.file)
      : await readMultilineInput();

    if (!rawInput.trim()) {
      console.log('\n⚠️ No input detected. Please paste your notes.\n');
      process.exit(1);
    }

    console.log('\n📥 Notes received. Processing...\n');

    console.log('🧹 Cleaning notes...');
    const cleaned = cleanRawText(rawInput);

    console.log('🔁 Removing duplicates...');
    const uniqueLines = dedupeLines(cleaned);

    if (uniqueLines.length === 0) {
      throw new Error('No usable notes found after cleaning.');
    }

    let timeItems = [];
    if (settings.estimateTime) {
      console.log('⏱ Estimating time...');
      timeItems = estimateTaskTimes(uniqueLines, settings.totalHours);
    }

    console.log('🧠 Preparing prompt...');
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

    console.log('🤖 Generating invoice text...');
    const startTime = Date.now();
    const output = await generateInvoiceText(prompt);
    const duration = ((Date.now() - startTime) / 1000).toFixed(1);

    let finalOutput = output;

    if (settings.format === 'json') {
      const parsed = tryParseJson(output);
      if (!parsed) {
        throw new Error('Model did not return valid JSON.');
      }

      finalOutput = JSON.stringify(parsed, null, 2);
    } else if (settings.estimateTime && timeItems.length > 0) {
      finalOutput += `\n\n${renderTimeSummary(timeItems, settings.language)}`;
    }

    console.log(`✅ Done in ${duration}s\n`);
    console.log(finalOutput);
    console.log('');

    if (settings.clipboard) {
      const copied = copyToClipboard(finalOutput);
      if (copied) {
        console.log(
          settings.language === 'sv'
            ? '📋 Resultatet kopierades till urklipp.'
            : '📋 Result copied to clipboard.',
        );
      } else {
        console.log(
          settings.language === 'sv'
            ? '⚠️ Kunde inte kopiera till urklipp på denna enhet.'
            : '⚠️ Could not copy to clipboard on this device.',
        );
      }
    }

    console.log(
      settings.language === 'sv'
        ? '\n✅ Klart! Du kan nu klistra in texten i din faktura.\n'
        : '\n✅ Done! You can now paste this into your invoice.\n',
    );
  } catch (error) {
    console.error(`\n❌ Error: ${error.message}\n`);
    process.exit(1);
  }
}

main();
