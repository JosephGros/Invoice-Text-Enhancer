import React from 'react';
import { Settings, InvoiceResponse } from '../types';

interface InvoiceGeneratorProps {
  settings: Settings;
}

const InvoiceGenerator: React.FC<InvoiceGeneratorProps> = ({
  settings,
}: InvoiceGeneratorProps) => {
  const [notes, setNotes] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [result, setResult] = React.useState<InvoiceResponse | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);

  const handleGenerate = async (): Promise<void> => {
    if (!notes.trim()) {
      setError('Please enter some notes');
      return;
    }

    setLoading(true);
    setError(null);
    setCopied(false);

    try {
      const response = await fetch('http://localhost:3000/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes, settings }),
      });

      if (!response.ok) {
        const data = (await response.json()) as { error: string };
        throw new Error(data.error || 'Failed to generate invoice text');
      }

      const data: InvoiceResponse = await response.json();
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (): void => {
    if (result?.output) {
      navigator.clipboard.writeText(result.output);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleClear = (): void => {
    setNotes('');
    setResult(null);
    setError(null);
  };

  return (
    <div className="space-y-6">
      {/* Input Section */}
      <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-xl font-semibold text-slate-900">
          📝 Your Work Notes
        </h2>

        <textarea
          value={notes}
          onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
            setNotes(e.target.value)
          }
          placeholder="Paste what you worked on today...
e.g.:
- Fixed bug in checkout flow
- Met with product team
- Updated documentation
- Implemented new dashboard widget"
          rows={8}
          className="block w-full rounded-lg border border-slate-300 px-4 py-3 text-slate-900 placeholder-slate-400 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />

        <div className="mt-4 flex gap-3">
          <button
            onClick={handleGenerate}
            disabled={loading || !notes.trim()}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-2 font-medium text-white transition-colors hover:bg-blue-700 disabled:bg-slate-300"
          >
            {loading ? (
              <>
                <svg className="h-5 w-5 animate-spin" viewBox="0 0 24 24">
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                    fill="none"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
                Generating...
              </>
            ) : (
              <>✨ Generate Invoice Text</>
            )}
          </button>

          {(notes || result) && (
            <button
              onClick={handleClear}
              className="rounded-lg border border-slate-300 px-6 py-2 font-medium text-slate-700 transition-colors hover:bg-slate-100"
            >
              Clear
            </button>
          )}
        </div>

        {error && (
          <div className="mt-4 rounded-lg bg-red-50 p-4 text-sm text-red-700">
            <p className="font-medium">Error</p>
            <p>{error}</p>
          </div>
        )}
      </div>

      {/* Result Section */}
      {result && (
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-semibold text-slate-900">
              ✅ Generated Text
            </h2>
            <div className="flex gap-2">
              <button
                onClick={handleCopy}
                className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                  copied
                    ? 'bg-green-100 text-green-700'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {copied ? '✓ Copied!' : '📋 Copy'}
              </button>
            </div>
          </div>

          <div className="mb-2 text-xs text-slate-500">
            Generated in {result.duration.toFixed(1)}s
          </div>

          <div className="space-y-2 rounded-lg bg-slate-50 p-4">
            <pre className="whitespace-pre-wrap break-words font-mono text-sm text-slate-900">
              {result.output}
            </pre>
          </div>

          {result.timeItems && result.timeItems.length > 0 && (
            <div className="mt-6 rounded-lg bg-blue-50 p-4">
              <h3 className="font-semibold text-slate-900">
                ⏱ Time Allocation
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-700">
                {result.timeItems.map((item, idx) => (
                  <li key={idx} className="flex justify-between">
                    <span>{item.task}</span>
                    <span className="font-medium">
                      {(item.minutes / 60).toFixed(1)}h
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {!result && !loading && notes && (
        <div className="rounded-lg border-2 border-dashed border-slate-300 p-8 text-center">
          <p className="text-sm text-slate-600">
            👇 Click "Generate Invoice Text" to transform your notes
          </p>
        </div>
      )}
    </div>
  );
};

export default InvoiceGenerator;
