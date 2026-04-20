import { useEffect, useState } from 'react';
import { api } from '../api';
import { Note, Settings, InvoiceResponse, TimeItem } from '../types';

const DEFAULT_SETTINGS: Settings = {
  language: 'en',
  style: 'standard',
  format: 'bullets',
  alts: 3,
  estimateTime: true,
  totalHours: 8,
};

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function minutesToH(m: number) {
  return (m / 60).toFixed(1) + 'h';
}

export default function EnhancePage() {
  const [dates, setDates] = useState<string[]>([]);
  const [selectedDate, setSelectedDate] = useState(todayISO());
  const [notesForDate, setNotesForDate] = useState<Note[]>([]);
  const [customNotes, setCustomNotes] = useState('');
  const [useCustom, setUseCustom] = useState(false);

  const [settings, setSettings] = useState<Settings>(() => {
    try {
      const s = localStorage.getItem('nc_settings');
      return s ? { ...DEFAULT_SETTINGS, ...JSON.parse(s) } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  const [result, setResult] = useState<InvoiceResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    api.getNoteDates().then((d) => {
      const all = [...new Set([todayISO(), ...d])];
      setDates(all);
    });
  }, []);

  useEffect(() => {
    api
      .getNotes(selectedDate)
      .then(setNotesForDate)
      .catch(() => {});
  }, [selectedDate]);

  const updateSetting = <K extends keyof Settings>(
    key: K,
    value: Settings[K],
  ) => {
    const next = { ...settings, [key]: value };
    setSettings(next);
    localStorage.setItem('nc_settings', JSON.stringify(next));
  };

  const notesText = useCustom
    ? customNotes
    : notesForDate
        .map((n) => (n.time ? `[${n.time}] ${n.description}` : n.description))
        .join('\n');

  const handleEnhance = async () => {
    setError(null);
    if (!notesText.trim()) {
      setError('No notes to enhance.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.enhance(notesText, settings);
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (result?.output) {
      navigator.clipboard.writeText(result.output);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100">
          Enhance
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Transform your raw notes into polished invoice text.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Left: Input + Settings */}
        <div className="space-y-5 lg:col-span-2">
          {/* Source picker */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
              Notes source
            </h2>
            <div className="flex gap-2">
              <button
                onClick={() => setUseCustom(false)}
                className={`flex-1 rounded-lg border py-2 text-sm font-medium transition ${
                  !useCustom
                    ? 'border-blue-400 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/50 dark:text-blue-300'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                By date
              </button>
              <button
                onClick={() => setUseCustom(true)}
                className={`flex-1 rounded-lg border py-2 text-sm font-medium transition ${
                  useCustom
                    ? 'border-blue-400 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/50 dark:text-blue-300'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                Custom text
              </button>
            </div>

            {!useCustom && (
              <div className="mt-3">
                <select
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  {dates.map((d) => (
                    <option key={d} value={d}>
                      {d === todayISO() ? `Today  (${d})` : d}
                    </option>
                  ))}
                </select>
                {notesForDate.length > 0 ? (
                  <ul className="mt-3 space-y-1.5">
                    {notesForDate.map((n) => (
                      <li
                        key={n.id}
                        className="flex gap-2 text-xs text-slate-600 dark:text-slate-300"
                      >
                        {n.time && (
                          <span className="shrink-0 font-mono text-slate-400 dark:text-slate-500">
                            {n.time}
                          </span>
                        )}
                        <span>{n.description}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-xs text-slate-400 dark:text-slate-500">
                    No notes for this date.
                  </p>
                )}
              </div>
            )}

            {useCustom && (
              <textarea
                value={customNotes}
                onChange={(e) => setCustomNotes(e.target.value)}
                rows={6}
                placeholder="Paste or type your notes here…"
                className="mt-3 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder-slate-500"
              />
            )}
          </div>

          {/* Settings */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-4 text-sm font-semibold text-slate-700 dark:text-slate-200">
              Settings
            </h2>
            <div className="space-y-4">
              {/* Language */}
              <div className="flex items-center justify-between">
                <label className="text-sm text-slate-600 dark:text-slate-300">
                  Language
                </label>
                <div className="flex overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700">
                  {['en', 'sv'].map((l) => (
                    <button
                      key={l}
                      onClick={() =>
                        updateSetting('language', l as 'en' | 'sv')
                      }
                      className={`px-3 py-1 text-sm font-medium transition ${
                        settings.language === l
                          ? 'bg-blue-600 text-white'
                          : 'bg-white text-slate-600 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      {l === 'en' ? 'English' : 'Swedish'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Style */}
              <div>
                <label className="block text-sm text-slate-600 dark:text-slate-300">
                  Style
                </label>
                <select
                  value={settings.style}
                  onChange={(e) =>
                    updateSetting(
                      'style',
                      e.target.value as 'short' | 'standard' | 'polished',
                    )
                  }
                  className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  <option value="short">Short</option>
                  <option value="standard">Standard</option>
                  <option value="polished">Polished</option>
                </select>
              </div>

              {/* Format */}
              <div>
                <label className="block text-sm text-slate-600 dark:text-slate-300">
                  Format
                </label>
                <select
                  value={settings.format}
                  onChange={(e) =>
                    updateSetting(
                      'format',
                      e.target.value as 'paragraph' | 'bullets' | 'json',
                    )
                  }
                  className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  <option value="bullets">Bullets</option>
                  <option value="paragraph">Paragraph</option>
                  <option value="json">JSON</option>
                </select>
              </div>

              {/* Alternatives */}
              <div>
                <label className="block text-sm text-slate-600 dark:text-slate-300">
                  Alternatives: {settings.alts}
                </label>
                <input
                  type="range"
                  min={1}
                  max={5}
                  value={settings.alts}
                  onChange={(e) =>
                    updateSetting('alts', parseInt(e.target.value))
                  }
                  className="mt-1 w-full accent-blue-600"
                />
              </div>

              {/* Estimate time */}
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={settings.estimateTime}
                  onChange={(e) =>
                    updateSetting('estimateTime', e.target.checked)
                  }
                  className="h-4 w-4 rounded text-blue-600"
                />
                <span className="text-sm text-slate-600 dark:text-slate-300">
                  Estimate time per task
                </span>
              </label>

              {settings.estimateTime && (
                <div>
                  <label className="block text-sm text-slate-600 dark:text-slate-300">
                    Total hours (optional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={0.5}
                    placeholder="e.g. 8"
                    value={settings.totalHours ?? ''}
                    onChange={(e) =>
                      updateSetting(
                        'totalHours',
                        e.target.value === ''
                          ? null
                          : parseFloat(e.target.value),
                      )
                    }
                    className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Generate button */}
          <button
            onClick={handleEnhance}
            disabled={loading || !notesText.trim()}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:bg-slate-300"
          >
            {loading ? (
              <>
                <svg
                  className="h-4 w-4 animate-spin"
                  viewBox="0 0 24 24"
                  fill="none"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                  />
                </svg>
                Enhancing…
              </>
            ) : (
              '✦ Enhance notes'
            )}
          </button>

          {error && (
            <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </div>
          )}
        </div>

        {/* Right: Result */}
        <div className="lg:col-span-3">
          {result ? (
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h2 className="font-semibold text-slate-900 dark:text-slate-100">
                      Result
                    </h2>
                    <p className="text-xs text-slate-400 dark:text-slate-500">
                      Generated in {result.duration.toFixed(1)}s
                    </p>
                  </div>
                  <button
                    onClick={handleCopy}
                    className={`rounded-lg px-4 py-1.5 text-sm font-medium transition ${
                      copied
                        ? 'bg-green-100 text-green-700'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {copied ? '✓ Copied!' : '📋 Copy'}
                  </button>
                </div>
                <pre className="whitespace-pre-wrap rounded-xl bg-slate-50 p-4 font-mono text-sm text-slate-800 dark:bg-slate-950 dark:text-slate-200">
                  {result.output}
                </pre>
              </div>

              {result.timeItems && result.timeItems.length > 0 && (
                <div className="rounded-2xl border border-blue-100 bg-blue-50 p-5 dark:border-blue-900 dark:bg-blue-950/30">
                  <h3 className="mb-3 font-semibold text-slate-800 dark:text-slate-100">
                    ⏱ Time allocation
                  </h3>
                  <ul className="space-y-2">
                    {result.timeItems.map((item: TimeItem, idx: number) => (
                      <li key={idx} className="flex justify-between text-sm">
                        <span className="text-slate-700 dark:text-slate-300">
                          {item.task}
                        </span>
                        <span className="font-medium text-slate-900 dark:text-slate-100">
                          {minutesToH(item.minutes)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <div className="flex h-full min-h-64 items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-800">
              <div className="text-center text-slate-400 dark:text-slate-500">
                <div className="mb-2 text-4xl">✦</div>
                <p className="text-sm">
                  Your enhanced invoice text will appear here.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
