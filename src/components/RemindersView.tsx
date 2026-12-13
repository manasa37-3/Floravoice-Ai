import { AlertCircle, Bell, BellRing, Check, Edit2, Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { api } from '../lib/api';
import type { Language, PlantRecord, ReminderRecord } from '../types';

interface RemindersViewProps {
  language: Language;
  plants: PlantRecord[];
  reminders: ReminderRecord[];
  onDataChanged: () => void;
}

const CATEGORIES: ReminderRecord['category'][] = [
  'Watering',
  'Fertilizing',
  'Leaf Health',
  'Cleaning',
  'Pest Inspection',
  'General',
];

function toDatetimeLocalValue(iso?: string): string {
  const d = iso ? new Date(iso) : new Date(Date.now() + 86400000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(
    d.getMinutes()
  )}`;
}

export function RemindersView({
  language,
  plants,
  reminders,
  onDataChanged,
}: RemindersViewProps) {
  const [filter, setFilter] = useState<'pending' | 'completed' | 'all'>('pending');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ReminderRecord['category']>('Watering');
  const [plantId, setPlantId] = useState<string>('');
  const [dueAt, setDueAt] = useState(toDatetimeLocalValue());
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notifStatus, setNotifStatus] = useState<string>(
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  const filtered = reminders.filter((r) => {
    if (filter === 'pending') return !r.completed;
    if (filter === 'completed') return Boolean(r.completed);
    return true;
  });

  function resetForm() {
    setEditingId(null);
    setTitle('');
    setCategory('Watering');
    setPlantId('');
    setDueAt(toDatetimeLocalValue());
    setNotes('');
    setError(null);
  }

  function startEdit(rem: ReminderRecord) {
    setEditingId(rem.id);
    setTitle(rem.title);
    setCategory(rem.category);
    setPlantId(rem.plant_id ? String(rem.plant_id) : '');
    setDueAt(toDatetimeLocalValue(rem.due_at));
    setNotes(rem.notes);
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !dueAt) {
      setError('Please enter a reminder title and due date/time.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload = {
        plant_id: plantId ? Number(plantId) : null,
        title: title.trim(),
        category,
        due_at: new Date(dueAt).toISOString(),
        notes: notes.trim(),
      };
      if (editingId) {
        await api.updateReminder(editingId, payload);
      } else {
        await api.createReminder(payload);
      }
      resetForm();
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save reminder.');
    } finally {
      setSaving(false);
    }
  }

  async function toggleComplete(rem: ReminderRecord) {
    await api.updateReminder(rem.id, { completed: rem.completed ? 0 : 1 });
    onDataChanged();
  }

  async function handleDelete(id: number) {
    await api.deleteReminder(id);
    onDataChanged();
  }

  async function requestBrowserNotifications() {
    if (typeof Notification === 'undefined') {
      setNotifStatus('unsupported');
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifStatus(perm);
    if (perm === 'granted') {
      new Notification('PlantCare AI Reminders Enabled', {
        body: 'You will receive notifications when plant care tasks are due.',
      });
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Form */}
      <section className="lg:col-span-5 bg-white border border-[#DCE5DE] rounded-2xl p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold text-[#112619]">
              {editingId
                ? language === 'te'
                  ? 'రిమైండర్ సవరించు'
                  : 'Edit Reminder'
                : language === 'te'
                ? 'కొత్త రిమైండర్ జోడించు'
                : 'Smart Care Reminders'}
            </h1>
            <p className="text-xs text-[#5A6E61] mt-0.5">
              Stored persistently in SQLite so your tasks stay saved across sessions.
            </p>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="p-1 text-[#5A6E61] hover:text-[#112619] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {error && (
            <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#4A5E51] mb-1">Task Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Water tomato plant, Add vermicompost, Inspect leaves"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7FAF8] border border-[#DCE5DE] text-sm text-[#132A1C]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#4A5E51] mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ReminderRecord['category'])}
                className="w-full px-3 py-2.5 rounded-xl bg-[#F7FAF8] border border-[#DCE5DE] text-sm text-[#132A1C]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5E51] mb-1">Linked Plant</label>
              <select
                value={plantId}
                onChange={(e) => setPlantId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#F7FAF8] border border-[#DCE5DE] text-sm text-[#132A1C]"
              >
                <option value="">General garden task</option>
                {plants.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4A5E51] mb-1">Date & Time *</label>
            <input
              type="datetime-local"
              required
              value={dueAt}
              onChange={(e) => setDueAt(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7FAF8] border border-[#DCE5DE] text-sm font-mono-nums text-[#132A1C]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4A5E51] mb-1">Notes (Optional)</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Check soil top 2 inches before watering"
              className="w-full px-3.5 py-2 rounded-xl bg-[#F7FAF8] border border-[#DCE5DE] text-sm text-[#132A1C]"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#155E3A] text-white text-sm font-medium hover:bg-[#104A2D] disabled:opacity-50 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{saving ? 'Saving...' : editingId ? 'Update Reminder' : 'Add Reminder'}</span>
          </button>
        </form>

        <div className="pt-4 border-t border-[#E8EFEA] flex items-center justify-between gap-3">
          <div className="text-xs text-[#5A6E61]">
            <p className="font-medium text-[#132A1C]">Browser Alerts</p>
            <p>Status: {notifStatus}</p>
          </div>
          {notifStatus !== 'granted' && notifStatus !== 'unsupported' && (
            <button
              type="button"
              onClick={requestBrowserNotifications}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EFF5F0] text-[#155E3A] text-xs font-medium hover:bg-[#E1EDE4] cursor-pointer whitespace-nowrap"
            >
              <BellRing className="w-3.5 h-3.5" />
              <span>Enable Alerts</span>
            </button>
          )}
        </div>
      </section>

      {/* Right Reminder Queue */}
      <section className="lg:col-span-7 bg-white border border-[#DCE5DE] rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[#112619]">Task Schedule</h2>
          <div className="flex items-center gap-1 p-1 bg-[#F2F6F3] rounded-lg">
            {(['pending', 'completed', 'all'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-3 py-1 text-xs font-medium rounded-md capitalize cursor-pointer transition-colors ${
                  filter === tab ? 'bg-white text-[#112619] shadow-sm' : 'text-[#556B5D]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <Bell className="w-8 h-8 text-[#96B09F] mx-auto" />
            <p className="text-sm font-medium text-[#132A1C]">No reminders in this view</p>
            <p className="text-xs text-[#5A6E61]">
              Create a watering, compost, or pest inspection reminder on the left — or ask the Voice Assistant!
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#EEF3EF]">
            {filtered.map((rem) => {
              const overdue = !rem.completed && new Date(rem.due_at).getTime() < Date.now();
              return (
                <li key={rem.id} className="py-4 flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => toggleComplete(rem)}
                      aria-label={rem.completed ? 'Mark incomplete' : 'Mark completed'}
                      className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                        rem.completed
                          ? 'bg-[#155E3A] border-[#155E3A] text-white'
                          : 'border-[#B5C8BA] hover:border-[#155E3A]'
                      }`}
                    >
                      {rem.completed ? <Check className="w-3.5 h-3.5" /> : null}
                    </button>
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-medium ${
                          rem.completed ? 'line-through text-[#7B9082]' : 'text-[#112619]'
                        }`}
                      >
                        {rem.title}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-[#5A6E61]">
                        <span>{rem.category}</span>
                        {rem.plant_name && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{rem.plant_name}</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className={`font-mono-nums ${overdue ? 'text-[#B91C1C] font-semibold' : ''}`}>
                          {new Date(rem.due_at).toLocaleString(undefined, {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                          {overdue ? ' (Overdue)' : ''}
                        </span>
                      </div>
                      {rem.notes && <p className="text-xs text-[#4A5E51] mt-1">{rem.notes}</p>}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEdit(rem)}
                      aria-label="Edit reminder"
                      className="p-1.5 text-[#5A6E61] hover:text-[#112619] cursor-pointer"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(rem.id)}
                      aria-label="Delete reminder"
                      className="p-1.5 text-[#5A6E61] hover:text-[#B91C1C] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
