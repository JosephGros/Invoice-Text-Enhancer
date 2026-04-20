import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import { useNavigate } from 'react-router-dom';

export default function AccountPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [hasApiKey, setHasApiKey] = useState(false);
  const [createdAt, setCreatedAt] = useState('');
  const [loadingInfo, setLoadingInfo] = useState(true);

  // API key form
  const [apiKey, setApiKey] = useState('');
  const [apiKeySaving, setApiKeySaving] = useState(false);
  const [apiKeyMsg, setApiKeyMsg] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  // Password form
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [pwdSaving, setPwdSaving] = useState(false);
  const [pwdMsg, setPwdMsg] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  useEffect(() => {
    api
      .getAccount()
      .then((data) => {
        setHasApiKey(data.hasApiKey);
        setCreatedAt(new Date(data.createdAt).toLocaleDateString());
      })
      .catch(() => {})
      .finally(() => setLoadingInfo(false));
  }, []);

  const handleSaveApiKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiKeyMsg(null);
    if (!apiKey.trim()) return;
    setApiKeySaving(true);
    try {
      await api.saveApiKey(apiKey.trim());
      setHasApiKey(true);
      setApiKey('');
      setApiKeyMsg({ type: 'ok', text: 'API key saved successfully.' });
    } catch (err) {
      setApiKeyMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Error saving key',
      });
    } finally {
      setApiKeySaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdMsg(null);
    if (newPwd !== confirmPwd) {
      setPwdMsg({ type: 'err', text: 'New passwords do not match' });
      return;
    }
    setPwdSaving(true);
    try {
      await api.changePassword(currentPwd, newPwd);
      setCurrentPwd('');
      setNewPwd('');
      setConfirmPwd('');
      setPwdMsg({ type: 'ok', text: 'Password changed successfully.' });
    } catch (err) {
      setPwdMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Error changing password',
      });
    } finally {
      setPwdSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="mx-auto max-w-2xl space-y-8 px-4 py-10 sm:px-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100">
          Account
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Manage your profile, API key, and password.
        </p>
      </div>

      {/* Profile info */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-4 font-semibold text-slate-900 dark:text-slate-100">
          Profile
        </h2>
        {loadingInfo ? (
          <p className="text-sm text-slate-400 dark:text-slate-500">Loading…</p>
        ) : (
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-500 dark:text-slate-400">Email</dt>
              <dd className="font-medium text-slate-900 dark:text-slate-100">
                {user?.email}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500 dark:text-slate-400">
                Member since
              </dt>
              <dd className="font-medium text-slate-900 dark:text-slate-100">
                {createdAt}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500 dark:text-slate-400">
                OpenAI API key
              </dt>
              <dd>
                {hasApiKey ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-700 dark:bg-green-950/50 dark:text-green-300">
                    ✓ Connected
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
                    Not set
                  </span>
                )}
              </dd>
            </div>
          </dl>
        )}
      </div>

      {/* API Key */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-1 font-semibold text-slate-900 dark:text-slate-100">
          OpenAI API Key
        </h2>
        <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">
          Required for the Enhance feature. Your key is stored securely and
          never shared.
        </p>
        <form onSubmit={handleSaveApiKey} className="space-y-3">
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="sk-..."
            className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder-slate-500"
          />
          {apiKeyMsg && (
            <p
              className={`text-sm ${apiKeyMsg.type === 'ok' ? 'text-green-600' : 'text-red-600'}`}
            >
              {apiKeyMsg.text}
            </p>
          )}
          <button
            type="submit"
            disabled={apiKeySaving || !apiKey.trim()}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:bg-slate-300"
          >
            {apiKeySaving
              ? 'Saving…'
              : hasApiKey
                ? 'Update API key'
                : 'Save API key'}
          </button>
        </form>
      </div>

      {/* Change password */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-4 font-semibold text-slate-900 dark:text-slate-100">
          Change Password
        </h2>
        <form onSubmit={handleChangePassword} className="space-y-3">
          <div>
            <label className="block text-sm text-slate-600 dark:text-slate-300">
              Current password
            </label>
            <input
              type="password"
              value={currentPwd}
              onChange={(e) => setCurrentPwd(e.target.value)}
              required
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-sm text-slate-600 dark:text-slate-300">
              New password
            </label>
            <input
              type="password"
              value={newPwd}
              onChange={(e) => setNewPwd(e.target.value)}
              required
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-sm text-slate-600 dark:text-slate-300">
              Confirm new password
            </label>
            <input
              type="password"
              value={confirmPwd}
              onChange={(e) => setConfirmPwd(e.target.value)}
              required
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
          {pwdMsg && (
            <p
              className={`text-sm ${pwdMsg.type === 'ok' ? 'text-green-600' : 'text-red-600'}`}
            >
              {pwdMsg.text}
            </p>
          )}
          <button
            type="submit"
            disabled={pwdSaving}
            className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-900 disabled:bg-slate-300"
          >
            {pwdSaving ? 'Saving…' : 'Change password'}
          </button>
        </form>
      </div>

      {/* Sign out */}
      <div className="rounded-2xl border border-red-100 bg-red-50 p-6 dark:border-red-900/60 dark:bg-red-950/30">
        <h2 className="mb-1 font-semibold text-slate-900 dark:text-slate-100">
          Sign out
        </h2>
        <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">
          You will be signed out of this device.
        </p>
        <button
          onClick={handleLogout}
          className="rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 dark:border-red-900 dark:bg-slate-950 dark:text-red-300 dark:hover:bg-red-950/40"
        >
          Sign out
        </button>
      </div>
    </div>
  );
}
