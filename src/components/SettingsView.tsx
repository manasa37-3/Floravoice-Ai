import { Check, CheckCircle2, ShieldCheck, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { api } from '../lib/api';
import type { Language, UserProfile } from '../types';

interface SettingsViewProps {
  profile: UserProfile;
  apiReady: boolean;
  onProfileSaved: (updated: UserProfile) => void;
  onDataChanged: () => void;
}

const TEST_CASES = [
  { id: 1, title: 'English voice question', how: 'Open Voice Assistant, press mic (or click an English prompt), verify transcript & spoken answer.' },
  { id: 2, title: 'Telugu voice question', how: 'Switch top bar to తెలుగు, speak in Telugu or click a Telugu prompt, verify natural Telugu reply & voice.' },
  { id: 3, title: 'Mixed Telugu-English command', how: 'Use Gemini Audio mode or type "Naa tomato leaves yellow avuthunnayi, em cheyali?" and verify bilingual reply.' },
  { id: 4, title: 'Plant image upload validation', how: 'Upload a JPG/PNG/WebP photo under 6 MB in Plant Identification; verify preview renders cleanly.' },
  { id: 5, title: 'AI plant identification', how: 'Click Identify Plant and check species name, Telugu name, confidence rationale, and Save to My Plants.' },
  { id: 6, title: 'Leaf disease screening', how: 'Upload a leaf photo in Disease Detection; verify cautious disclaimer, symptoms, safe steps, and zero unsafe dosages.' },
  { id: 7, title: 'AI Plant Doctor consultation', how: 'Select a saved plant in Plant Doctor and ask a follow-up question; confirm context memory across turns.' },
  { id: 8, title: 'Reminder creation', how: 'Add a watering reminder manually in Reminders or ask Voice Assistant "Remind me to water tomorrow".' },
  { id: 9, title: 'Reminder persistence', how: 'Reload the page and confirm saved reminders, plants, and conversation history persist from SQLite.' },
  { id: 10, title: 'Saved plant CRUD management', how: 'Create, edit, log watering, and delete a plant inside My Plants; confirm dashboard counts update.' },
  { id: 11, title: 'Growth photo comparison', how: 'Upload two dated photos of the same plant in Growth Monitoring and run visual comparison.' },
  { id: 12, title: 'Mobile responsiveness', how: 'Resize viewport to 375px width; verify sidebar collapses into menu drawer and controls stay readable.' },
];

export function SettingsView({
  profile,
  apiReady,
  onProfileSaved,
  onDataChanged,
}: SettingsViewProps) {
  const [name, setName] = useState(profile.name);
  const [preferredLang, setPreferredLang] = useState<Language>(profile.preferred_language);
  const [climate, setClimate] = useState(profile.location_climate);
  const [autoSpeak, setAutoSpeak] = useState(Boolean(profile.voice_auto_speak));
  const [ttsEngine, setTtsEngine] = useState<'gemini' | 'browser'>(profile.tts_engine);
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [wipeNotice, setWipeNotice] = useState<string | null>(null);
  const [checkedTests, setCheckedTests] = useState<Record<number, boolean>>({});

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await api.updateProfile({
        name,
        preferred_language: preferredLang,
        location_climate: climate,
        voice_auto_speak: autoSpeak ? 1 : 0,
        tts_engine: ttsEngine,
      });
      onProfileSaved(updated);
      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 2500);
    } finally {
      setSaving(false);
    }
  }

  async function handleWipe(scope: 'conversations' | 'analyses' | 'all') {
    await api.wipeUserData(scope);
    setWipeNotice(
      scope === 'conversations'
        ? 'All voice and Plant Doctor conversation history deleted.'
        : scope === 'analyses'
        ? 'All saved plant identification and disease screening records deleted.'
        : 'All personal plants, reminders, growth logs, analyses, and conversations have been cleared.'
    );
    onDataChanged();
  }

  const completedTestsCount = Object.values(checkedTests).filter(Boolean).length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Profile, Language & Voice Preferences */}
        <section className="lg:col-span-6 bg-white border border-[#DCE5DE] rounded-2xl p-6 space-y-5">
          <div>
            <h1 className="text-xl font-semibold text-[#112619]">Settings & Voice Preferences</h1>
            <p className="text-xs text-[#5A6E61] mt-0.5">
              Customize language, climate context, and Telugu/English voice synthesis.
            </p>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#4A5E51] mb-1">Display Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7FAF8] border border-[#DCE5DE] text-sm text-[#132A1C]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A5E51] mb-1">
                Local Climate / Region Context (Improves Watering & Care Advice)
              </label>
              <input
                type="text"
                value={climate}
                onChange={(e) => setClimate(e.target.value)}
                placeholder="e.g., Hyderabad Semi-Arid / Coastal Andhra Humid"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7FAF8] border border-[#DCE5DE] text-sm text-[#132A1C]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#4A5E51] mb-1">Default Language</label>
                <select
                  value={preferredLang}
                  onChange={(e) => setPreferredLang(e.target.value as Language)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#F7FAF8] border border-[#DCE5DE] text-sm"
                >
                  <option value="en">English</option>
                  <option value="te">తెలుగు (Telugu)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A5E51] mb-1">Voice Output Engine</label>
                <select
                  value={ttsEngine}
                  onChange={(e) => setTtsEngine(e.target.value as 'gemini' | 'browser')}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#F7FAF8] border border-[#DCE5DE] text-sm"
                >
                  <option value="gemini">Gemini Natural Voice TTS (Best Telugu)</option>
                  <option value="browser">Browser SpeechSynthesis (Instant)</option>
                </select>
              </div>
            </div>

            <label className="flex items-center gap-3 pt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={autoSpeak}
                onChange={(e) => setAutoSpeak(e.target.checked)}
                className="h-4 w-4 rounded border-[#B7C9BC] text-[#155E3A]"
              />
              <span className="text-sm text-[#233D2D]">
                Automatically read Voice Assistant responses aloud
              </span>
            </label>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 rounded-xl bg-[#155E3A] text-white text-sm font-medium hover:bg-[#104A2D] disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Preferences'}
              </button>
              {savedBanner && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#166534]">
                  <Check className="w-4 h-4" /> Saved
                </span>
              )}
            </div>
          </form>
        </section>

        {/* Privacy & User-Controlled Data Management */}
        <section className="lg:col-span-6 bg-white border border-[#DCE5DE] rounded-2xl p-6 space-y-5">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#155E3A] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-base font-semibold text-[#112619]">Privacy, Security & Data Control</h2>
              <p className="text-xs text-[#5A6E61] mt-0.5 leading-relaxed">
                All Gemini AI calls execute strictly on the Node.js backend so API credentials remain private. Microphone access activates only when you explicitly press the record button.
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#F7FAF8] border border-[#E5EDE7] text-xs space-y-1">
            <p className="font-semibold text-[#112619]">Server Configuration Summary</p>
            <p className="text-[#4A5E51]">
              Gemini Backend Connection: <span className="font-medium text-[#155E3A]">{apiReady ? 'Configured' : 'Awaiting Secret'}</span>
            </p>
            <p className="text-[#4A5E51]">Persistent Storage: Local SQLite relational database with parameterized queries</p>
          </div>

          {wipeNotice && (
            <div className="p-3 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-xs text-[#166534]">
              {wipeNotice}
            </div>
          )}

          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-[#112619]">User-Controlled Data Deletion</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleWipe('conversations')}
                className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border border-[#DCE5DE] text-xs font-medium text-[#344E3D] hover:bg-[#FEF2F2] hover:text-[#991B1B] hover:border-[#FECACA] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear All Conversations</span>
              </button>
              <button
                type="button"
                onClick={() => handleWipe('analyses')}
                className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border border-[#DCE5DE] text-xs font-medium text-[#344E3D] hover:bg-[#FEF2F2] hover:text-[#991B1B] hover:border-[#FECACA] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear Image Analyses</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => handleWipe('all')}
              className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-xs font-medium text-[#991B1B] hover:bg-[#FEE2E2] cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Reset All Personal Garden Data</span>
            </button>
          </div>
        </section>
      </div>

      {/* Interactive 12-Point Testing & Verification Guide */}
      <section className="bg-white border border-[#DCE5DE] rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#112619]">
              Feature Verification & Testing Guide
            </h2>
            <p className="text-xs text-[#5A6E61] mt-0.5">
              Use this interactive checklist to verify all 12 core PlantCare AI scenarios during demonstration.
            </p>
          </div>
          <span className="text-xs font-mono-nums font-semibold text-[#155E3A]">
            {completedTestsCount} / {TEST_CASES.length} Verified
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {TEST_CASES.map((tc) => {
            const done = Boolean(checkedTests[tc.id]);
            return (
              <label
                key={tc.id}
                className={`flex items-start gap-3 p-3.5 rounded-xl border transition-colors cursor-pointer ${
                  done ? 'bg-[#F3FAF5] border-[#B8DEC3]' : 'bg-[#FAFCFA] border-[#E6EEE8]'
                }`}
              >
                <input
                  type="checkbox"
                  checked={done}
                  onChange={() =>
                    setCheckedTests((prev) => ({ ...prev, [tc.id]: !prev[tc.id] }))
                  }
                  className="mt-0.5 h-4 w-4 rounded border-[#B7C9BC] text-[#155E3A]"
                />
                <div className="text-xs">
                  <p className="font-semibold text-[#112619] flex items-center gap-1.5">
                    <span>
                      {String(tc.id).padStart(2, '0')}. {tc.title}
                    </span>
                    {done && <CheckCircle2 className="w-3.5 h-3.5 text-[#155E3A]" />}
                  </p>
                  <p className="text-[#5A6E61] mt-0.5 leading-relaxed">{tc.how}</p>
                </div>
              </label>
            );
          })}
        </div>
      </section>
    </div>
  );
}
