import { Settings } from '../types';

const SettingsPanel = ({
  settings,
  onSettingsChange,
}: {
  settings: Settings;
  onSettingsChange: (settings: Settings) => void;
}) => {
  const handleChange = <K extends keyof Settings>(
    key: K,
    value: Settings[K],
  ) => {
    onSettingsChange({ ...settings, [key]: value });
  };

  return (
    <div className="space-y-8">
      <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-6 text-xl font-semibold text-slate-900">
          Configure Your Preferences
        </h2>

        {/* Language */}
        <div className="mb-8 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Language
            </label>
            <div className="mt-2 space-y-2">
              {['en', 'sv'].map((lang) => (
                <label key={lang} className="flex items-center">
                  <input
                    type="radio"
                    name="language"
                    value={lang}
                    checked={settings.language === lang}
                    onChange={(e) =>
                      handleChange('language', e.target.value as 'en' | 'sv')
                    }
                    className="h-4 w-4 text-blue-600"
                  />
                  <span className="ml-2 text-sm text-slate-700">
                    {lang === 'en' ? 'English' : 'Swedish'}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Style */}
          <div>
            <label className="block text-sm font-medium text-slate-700">
              Writing Style
            </label>
            <select
              value={settings.style}
              onChange={(e) =>
                handleChange(
                  'style',
                  e.target.value as 'short' | 'standard' | 'polished',
                )
              }
              className="mt-2 block w-full rounded-md border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="short">Short</option>
              <option value="standard">Standard</option>
              <option value="polished">Polished</option>
            </select>
            <p className="mt-2 text-xs text-slate-500">
              Choose how professional/detailed the output should be
            </p>
          </div>
        </div>

        {/* Format */}
        <div className="mb-8">
          <label className="block text-sm font-medium text-slate-700">
            Output Format
          </label>
          <div className="mt-2 space-y-3">
            {[
              {
                value: 'bullets',
                label: 'Bullets',
                desc: 'Clean bullet points',
              },
              {
                value: 'paragraph',
                label: 'Paragraph',
                desc: 'Full paragraphs',
              },
              { value: 'json', label: 'JSON', desc: 'Structured data' },
            ].map((fmt) => (
              <label
                key={fmt.value}
                className="flex items-start rounded-lg border border-slate-200 p-3 hover:bg-slate-50"
              >
                <input
                  type="radio"
                  name="format"
                  value={fmt.value}
                  checked={settings.format === fmt.value}
                  onChange={(e) =>
                    handleChange(
                      'format',
                      e.target.value as 'paragraph' | 'bullets' | 'json',
                    )
                  }
                  className="mt-1 h-4 w-4 text-blue-600"
                />
                <div className="ml-3">
                  <span className="text-sm font-medium text-slate-900">
                    {fmt.label}
                  </span>
                  <p className="text-xs text-slate-500">{fmt.desc}</p>
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* Alternatives */}
        <div className="mb-8 grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="alts"
              className="block text-sm font-medium text-slate-700"
            >
              Number of Alternatives
            </label>
            <input
              id="alts"
              type="number"
              min="1"
              max="5"
              value={settings.alts}
              onChange={(e) =>
                handleChange(
                  'alts',
                  Math.max(1, Math.min(5, parseInt(e.target.value))),
                )
              }
              className="mt-2 block w-full rounded-md border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Time Estimation */}
        <div className="space-y-4 rounded-lg bg-blue-50 p-4">
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={settings.estimateTime}
              onChange={(e) => handleChange('estimateTime', e.target.checked)}
              className="h-4 w-4 text-blue-600"
            />
            <span className="ml-2 font-medium text-slate-900">
              Automatically estimate time
            </span>
          </label>

          {settings.estimateTime && (
            <div className="ml-6 space-y-2">
              <label
                htmlFor="totalHours"
                className="block text-sm text-slate-700"
              >
                Total working hours (optional)
              </label>
              <input
                id="totalHours"
                type="number"
                min="0"
                step="0.5"
                placeholder="e.g., 8"
                value={settings.totalHours ?? ''}
                onChange={(e) =>
                  handleChange(
                    'totalHours',
                    e.target.value === '' ? null : parseFloat(e.target.value),
                  )
                }
                className="block w-full rounded-md border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
              <p className="text-xs text-slate-600">
                Leave empty to use heuristic estimates
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Summary */}
      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
        <h3 className="font-semibold text-slate-900">Current Configuration</h3>
        <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
          <div>
            <dt className="text-slate-600">Language</dt>
            <dd className="font-medium text-slate-900">
              {settings.language === 'en' ? 'English' : 'Swedish'}
            </dd>
          </div>
          <div>
            <dt className="text-slate-600">Style</dt>
            <dd className="font-medium text-slate-900 capitalize">
              {settings.style}
            </dd>
          </div>
          <div>
            <dt className="text-slate-600">Format</dt>
            <dd className="font-medium text-slate-900 capitalize">
              {settings.format}
            </dd>
          </div>
          <div>
            <dt className="text-slate-600">Alternatives</dt>
            <dd className="font-medium text-slate-900">{settings.alts}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
};

export default SettingsPanel;
