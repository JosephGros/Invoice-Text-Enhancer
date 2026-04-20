import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { Note } from '../types';

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function formatDate(iso: string) {
  return new Date(iso + 'T00:00:00').toLocaleDateString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function autoGrowTextarea(el: HTMLTextAreaElement, maxHeight = 220) {
  el.style.height = 'auto';
  const nextHeight = Math.min(el.scrollHeight, maxHeight);
  el.style.height = `${nextHeight}px`;
  el.style.overflowY = el.scrollHeight > maxHeight ? 'auto' : 'hidden';
}

export default function NotesPage() {
  const [selectedDate, setSelectedDate] = useState(todayISO());
  const [dates, setDates] = useState<string[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(false);

  // Add form
  const [time, setTime] = useState('');
  const [desc, setDesc] = useState('');
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  // Edit state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editTime, setEditTime] = useState('');
  const [editDesc, setEditDesc] = useState('');

  const loadDates = async () => {
    const d = await api.getNoteDates();
    setDates(d);
    // Ensure today appears in the list
    if (!d.includes(todayISO())) setDates([todayISO(), ...d]);
  };

  const loadNotes = async (date: string) => {
    setLoading(true);
    try {
      const n = await api.getNotes(date);
      setNotes(n);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDates();
  }, []);

  useEffect(() => {
    loadNotes(selectedDate);
  }, [selectedDate]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError(null);
    if (!desc.trim()) return;
    setAdding(true);
    try {
      const note = await api.addNote(selectedDate, time, desc.trim());
      setNotes((prev) => [...prev, note]);
      setDesc('');
      setTime('');
      // refresh dates in case this is a new day
      loadDates();
    } catch (err) {
      setAddError(err instanceof Error ? err.message : 'Error adding note');
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async (id: number) => {
    await api.deleteNote(id);
    setNotes((prev) => prev.filter((n) => n.id !== id));
  };

  const startEdit = (note: Note) => {
    setEditingId(note.id);
    setEditTime(note.time);
    setEditDesc(note.description);
  };

  const handleSaveEdit = async (id: number) => {
    const updated = await api.updateNote(id, {
      time: editTime,
      description: editDesc,
    });
    setNotes((prev) => prev.map((n) => (n.id === id ? updated : n)));
    setEditingId(null);
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100">
            Notes
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Keep a log of what you work on each day.
          </p>
        </div>
      </div>

      {/* Date picker strip */}
      <div className="mb-6 flex gap-2 overflow-x-auto pb-1">
        {[...new Set([todayISO(), ...dates])].slice(0, 14).map((d) => (
          <button
            key={d}
            onClick={() => setSelectedDate(d)}
            className={`shrink-0 rounded-xl border px-4 py-2 text-sm font-medium transition ${
              selectedDate === d
                ? 'border-blue-500 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/50 dark:text-blue-300'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            {d === todayISO()
              ? 'Today'
              : new Date(d + 'T00:00:00').toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                })}
          </button>
        ))}
        {/* Manual date input */}
        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="shrink-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
        />
      </div>

      {/* Selected date heading */}
      <h2 className="mb-4 text-base font-semibold text-slate-700 dark:text-slate-200">
        {formatDate(selectedDate)}
      </h2>

      {/* Notes list */}
      <div className="mb-6 space-y-3">
        {loading && (
          <p className="text-sm text-slate-400 dark:text-slate-500">Loading…</p>
        )}
        {!loading && notes.length === 0 && (
          <div className="rounded-xl border-2 border-dashed border-slate-200 p-8 text-center dark:border-slate-800">
            <p className="text-sm text-slate-400 dark:text-slate-500">
              No notes yet for this day. Add one below!
            </p>
          </div>
        )}
        {notes.map((note) =>
          editingId === note.id ? (
            <div
              key={note.id}
              className="rounded-xl border border-blue-300 bg-blue-50 p-4 shadow-sm dark:border-blue-900 dark:bg-blue-950/30"
            >
              <div className="flex gap-2">
                <input
                  type="text"
                  value={editTime}
                  onChange={(e) => setEditTime(e.target.value)}
                  placeholder="e.g. 30m, 2h"
                  className="w-28 shrink-0 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
                <textarea
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  onInput={(e) => autoGrowTextarea(e.currentTarget, 160)}
                  onFocus={(e) => autoGrowTextarea(e.currentTarget, 160)}
                  rows={2}
                  className="flex-1 resize-none rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
              <div className="mt-2 flex gap-2">
                <button
                  onClick={() => handleSaveEdit(note.id)}
                  className="rounded-lg bg-blue-600 px-3 py-1 text-xs font-medium text-white hover:bg-blue-700"
                >
                  Save
                </button>
                <button
                  onClick={() => setEditingId(null)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-900"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div
              key={note.id}
              className="group flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              {note.time && (
                <span className="mt-0.5 shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-mono font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  {note.time}
                </span>
              )}
              <p className="flex-1 text-sm text-slate-800 dark:text-slate-200">
                {note.description}
              </p>
              <div className="flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                <button
                  onClick={() => startEdit(note)}
                  className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  title="Edit"
                >
                  ✎
                </button>
                <button
                  onClick={() => handleDelete(note.id)}
                  className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  title="Delete"
                >
                  ✕
                </button>
              </div>
            </div>
          ),
        )}
      </div>

      {/* Add note form */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h3 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
          + Add a note
        </h3>
        <form onSubmit={handleAdd} className="space-y-3">
          <div className="flex gap-3">
            <div className="w-36 shrink-0">
              <label className="block text-xs text-slate-500 dark:text-slate-400">
                Duration (optional)
              </label>
              <input
                type="text"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                placeholder="e.g. 30m, 2h"
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder-slate-500"
              />
            </div>
            <div className="flex-1">
              <label className="block text-xs text-slate-500 dark:text-slate-400">
                What did you work on?
              </label>
              <textarea
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                onInput={(e) => autoGrowTextarea(e.currentTarget)}
                onFocus={(e) => autoGrowTextarea(e.currentTarget)}
                rows={3}
                placeholder="e.g. Fixed checkout bug, met with client…"
                className="mt-1 block w-full resize-none rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder-slate-500"
              />
            </div>
          </div>
          {addError && <p className="text-sm text-red-600">{addError}</p>}
          <button
            type="submit"
            disabled={adding || !desc.trim()}
            className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:bg-slate-300"
          >
            {adding ? 'Adding…' : 'Add note'}
          </button>
        </form>
      </div>
    </div>
  );
}
