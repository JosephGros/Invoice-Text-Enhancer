import { Link } from 'react-router-dom';
import { useAuth } from '../AuthContext';

const FEATURES = [
  {
    icon: '📝',
    title: 'Capture your work',
    desc: 'Log what you did with timestamps. Build a clear record of your day, task by task.',
  },
  {
    icon: '✦',
    title: 'Enhance with AI',
    desc: 'Turn rough notes into polished, customer-ready invoice text in seconds.',
  },
  {
    icon: '📅',
    title: 'Organised by day',
    desc: 'Browse your notes by date. Never lose track of what you worked on.',
  },
  {
    icon: '🔒',
    title: 'Your key, your data',
    desc: 'Connect your own OpenAI API key. We never store your prompts or results.',
  },
];

export default function HomePage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 transition-colors dark:from-slate-950 dark:to-slate-900">
      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 py-20 text-center sm:px-6 lg:px-8">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-4 py-1.5 text-sm font-medium text-blue-700 dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-300">
          <span>✦</span> AI-powered work note enhancer
        </div>
        <h1 className="text-5xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100 sm:text-6xl">
          From messy notes
          <br />
          <span className="text-blue-600">to polished invoices.</span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-xl text-slate-600 dark:text-slate-300">
          NoteCraft helps you capture what you worked on throughout the day,
          then transforms those rough notes into clear, professional
          invoice-ready text — powered by AI.
        </p>
        <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
          {user ? (
            <>
              <Link
                to="/notes"
                className="rounded-xl bg-blue-600 px-8 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-blue-700"
              >
                Go to Notes →
              </Link>
              <Link
                to="/enhance"
                className="rounded-xl border border-slate-300 bg-white px-8 py-3 text-base font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Enhance Notes
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-xl bg-blue-600 px-8 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-blue-700"
              >
                Get started free →
              </Link>
              <Link
                to="/login"
                className="rounded-xl border border-slate-300 bg-white px-8 py-3 text-base font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Sign in
              </Link>
            </>
          )}
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-4 pb-24 sm:px-6 lg:px-8">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-colors dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="mb-3 text-3xl">{f.icon}</div>
              <h3 className="mb-1 font-semibold text-slate-900 dark:text-slate-100">
                {f.title}
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {f.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="border-t border-slate-200 bg-white transition-colors dark:border-slate-800 dark:bg-slate-950/60">
        <div className="mx-auto max-w-4xl px-4 py-20 text-center sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-slate-900 dark:text-slate-100">
            How it works
          </h2>
          <div className="mt-12 grid gap-8 text-left sm:grid-cols-3">
            {[
              {
                step: '01',
                title: 'Add your notes',
                desc: 'Throughout the day, jot down what you worked on with optional times.',
              },
              {
                step: '02',
                title: 'Hit Enhance',
                desc: 'Pick your language, style. NoteCraft rewrites your notes into invoice text.',
              },
              {
                step: '03',
                title: 'Copy & invoice',
                desc: 'Copy the polished result straight into your invoice. Done.',
              },
            ].map((s) => (
              <div key={s.step}>
                <div className="mb-3 text-4xl font-black text-blue-100 dark:text-blue-950">
                  {s.step}
                </div>
                <h3 className="mb-1 font-semibold text-slate-900 dark:text-slate-100">
                  {s.title}
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {s.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 py-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
        NoteCraft — professional invoice text, effortlessly.
      </footer>
    </div>
  );
}
