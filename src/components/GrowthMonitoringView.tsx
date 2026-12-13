import {
  AlertCircle,
  GitCompare,
  Loader2,
  Plus,
  Trash2,
  TrendingUp,
  Volume2,
} from 'lucide-react';
import { useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../lib/api';
import { speakText } from '../lib/speech';
import type { GrowthComparisonResult, GrowthEntry, Language, PlantRecord } from '../types';
import { BotanicalImage } from './BotanicalImage';

interface GrowthMonitoringViewProps {
  language: Language;
  ttsEngine: 'gemini' | 'browser';
  plants: PlantRecord[];
  entries: GrowthEntry[];
  onDataChanged: () => void;
}

export function GrowthMonitoringView({
  language,
  ttsEngine,
  plants,
  entries,
  onDataChanged,
}: GrowthMonitoringViewProps) {
  const [selectedPlantId, setSelectedPlantId] = useState<string>(plants[0] ? String(plants[0].id) : '');
  const [capturedAt, setCapturedAt] = useState(new Date().toISOString().slice(0, 10));
  const [heightCm, setHeightCm] = useState('');
  const [leafCount, setLeafCount] = useState('');
  const [notes, setNotes] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const [beforeId, setBeforeId] = useState<string>('');
  const [afterId, setAfterId] = useState<string>('');
  const [comparing, setComparing] = useState(false);
  const [comparison, setComparison] = useState<GrowthComparisonResult | null>(null);
  const [comparedPair, setComparedPair] = useState<{ before: GrowthEntry; after: GrowthEntry } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const plantEntries = selectedPlantId
    ? entries.filter((e) => String(e.plant_id) === selectedPlantId)
    : entries;

  const chartData = [...plantEntries]
    .reverse()
    .filter((e) => e.height_cm !== null || e.leaf_count !== null)
    .map((e) => ({
      date: e.captured_at,
      height: e.height_cm ?? undefined,
      leaves: e.leaf_count ?? undefined,
    }));

  async function handleAddEntry(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPlantId || !photoFile) {
      setError('Select a plant and upload a dated photograph.');
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append('plant_id', selectedPlantId);
      fd.append('image', photoFile);
      fd.append('captured_at', capturedAt);
      if (heightCm) fd.append('height_cm', heightCm);
      if (leafCount) fd.append('leaf_count', leafCount);
      fd.append('notes', notes);
      await api.addGrowthEntry(fd);
      setPhotoFile(null);
      setHeightCm('');
      setLeafCount('');
      setNotes('');
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save growth photograph.');
    } finally {
      setUploading(false);
    }
  }

  async function handleCompare() {
    if (!beforeId || !afterId || beforeId === afterId) {
      setError('Choose two different dated photographs to compare.');
      return;
    }
    setError(null);
    setComparing(true);
    try {
      const res = await api.compareGrowth(Number(beforeId), Number(afterId), language);
      setComparison(res.comparison);
      setComparedPair({ before: res.beforeEntry, after: res.afterEntry });
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Growth comparison failed.');
    } finally {
      setComparing(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Upload Dated Snapshot */}
        <section className="lg:col-span-5 bg-white border border-[#DCE5DE] rounded-2xl p-6 space-y-4">
          <div>
            <h1 className="text-xl font-semibold text-[#112619]">
              {language === 'te' ? 'మొక్క పెరుగుదల పర్యవేక్షణ' : 'Plant Growth Monitoring'}
            </h1>
            <p className="text-xs text-[#5A6E61] mt-1">
              Log dated photographs of the same plant and compare visual canopy, leaf, and color changes over time.
            </p>
          </div>

          <form onSubmit={handleAddEntry} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-[#4A5E51] mb-1">Select Plant *</label>
              <select
                value={selectedPlantId}
                onChange={(e) => {
                  setSelectedPlantId(e.target.value);
                  setBeforeId('');
                  setAfterId('');
                }}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7FAF8] border border-[#DCE5DE] text-sm"
              >
                <option value="">All Saved Plants</option>
                {plants.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-[#4A5E51] mb-1">Date *</label>
                <input
                  type="date"
                  required
                  value={capturedAt}
                  onChange={(e) => setCapturedAt(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-xl bg-[#F7FAF8] border border-[#DCE5DE] text-xs font-mono-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A5E51] mb-1">Height (cm)</label>
                <input
                  type="number"
                  step="0.5"
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                  placeholder="Optional"
                  className="w-full px-2.5 py-2 rounded-xl bg-[#F7FAF8] border border-[#DCE5DE] text-xs font-mono-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4A5E51] mb-1">Leaf Count</label>
                <input
                  type="number"
                  value={leafCount}
                  onChange={(e) => setLeafCount(e.target.value)}
                  placeholder="Optional"
                  className="w-full px-2.5 py-2 rounded-xl bg-[#F7FAF8] border border-[#DCE5DE] text-xs font-mono-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A5E51] mb-1">Growth Photograph *</label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
                className="w-full text-xs text-[#4A5E51] file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-[#EFF5F0] file:text-[#155E3A] file:font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A5E51] mb-1">Observation Notes</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., Two new shoots visible after compost feeding"
                className="w-full px-3.5 py-2 rounded-xl bg-[#F7FAF8] border border-[#DCE5DE] text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={uploading || !selectedPlantId || !photoFile}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#155E3A] text-white text-sm font-medium hover:bg-[#104A2D] disabled:opacity-45 cursor-pointer"
            >
              {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              <span>{uploading ? 'Uploading...' : 'Log Growth Photo'}</span>
            </button>
          </form>
        </section>

        {/* AI Side-by-Side Comparison Studio */}
        <section className="lg:col-span-7 bg-white border border-[#DCE5DE] rounded-2xl p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-[#112619]">Compare Two Dated Photographs</h2>
            <p className="text-xs text-[#5A6E61] mt-0.5">
              Select an earlier photo and a newer photo to inspect visual foliage & color progression with Gemini Vision.
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#4A5E51] mb-1">Earlier Photo (Before)</label>
              <select
                value={beforeId}
                onChange={(e) => setBeforeId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F7FAF8] border border-[#DCE5DE] text-xs"
              >
                <option value="">Choose earlier entry...</option>
                {plantEntries.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.captured_at} — {entry.plant_name} {entry.notes ? `(${entry.notes.slice(0, 28)})` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5E51] mb-1">Current Photo (After)</label>
              <select
                value={afterId}
                onChange={(e) => setAfterId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F7FAF8] border border-[#DCE5DE] text-xs"
              >
                <option value="">Choose current entry...</option>
                {plantEntries.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.captured_at} — {entry.plant_name} {entry.notes ? `(${entry.notes.slice(0, 28)})` : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="button"
            disabled={comparing || !beforeId || !afterId || beforeId === afterId}
            onClick={handleCompare}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#155E3A] text-white text-sm font-medium hover:bg-[#104A2D] disabled:opacity-45 cursor-pointer"
          >
            {comparing ? <Loader2 className="w-4 h-4 animate-spin" /> : <GitCompare className="w-4 h-4" />}
            <span>{comparing ? 'Comparing Photographs...' : 'Run Visual Growth Comparison'}</span>
          </button>

          {comparison && comparedPair ? (
            <div className="pt-4 border-t border-[#E8EFEA] space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <p className="text-xs font-mono-nums text-[#5A6E61]">Before · {comparedPair.before.captured_at}</p>
                  <div className="aspect-[4/3] rounded-xl overflow-hidden border border-[#DCE5DE]">
                    <BotanicalImage src={comparedPair.before.image_url} alt="Earlier plant photo" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs font-mono-nums text-[#155E3A] font-medium">
                    After · {comparedPair.after.captured_at}
                  </p>
                  <div className="aspect-[4/3] rounded-xl overflow-hidden border border-[#155E3A]/40">
                    <BotanicalImage src={comparedPair.after.image_url} alt="Current plant photo" />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-[#5A6E61]">Visual Trend</p>
                  <p className="text-lg font-semibold text-[#112619]">{comparison.overallTrend}</p>
                </div>
                <button
                  type="button"
                  onClick={() => speakText({ text: comparison.spokenSummary, language, engine: ttsEngine })}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D4E0D7] text-xs font-medium text-[#132A1C] hover:bg-[#EFF5F0] cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Speak Summary</span>
                </button>
              </div>

              <p className="text-sm text-[#243E2E]">{comparison.generalCondition}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-[#FAFCFA] border border-[#E6EEE8]">
                  <p className="font-semibold text-[#155E3A]">Visible Growth Changes</p>
                  <ul className="mt-1.5 list-disc list-inside space-y-1 text-[#2B4635]">
                    {comparison.visibleGrowthChanges.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div className="p-3.5 rounded-xl bg-[#FAFCFA] border border-[#E6EEE8]">
                  <p className="font-semibold text-[#155E3A]">Leaf & Color Observations</p>
                  <ul className="mt-1.5 list-disc list-inside space-y-1 text-[#2B4635]">
                    {comparison.leafChanges.map((item, i) => (
                      <li key={`l-${i}`}>{item}</li>
                    ))}
                    {comparison.colorChanges.map((item, i) => (
                      <li key={`c-${i}`}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#92400E]">
                <span className="font-semibold">Visual vs. Scientific Measurement Note: </span>
                {comparison.scientificNote}
              </div>
            </div>
          ) : (
            <div className="py-10 text-center text-xs text-[#5A6E61] bg-[#F8FBF9] rounded-xl border border-[#E8EFEA]">
              Log at least 2 photographs of a plant on different dates to run side-by-side AI growth comparison.
            </div>
          )}
        </section>
      </div>

      {/* Measured Growth Chart (when user enters height/leaf counts) */}
      {chartData.length >= 2 && (
        <section className="bg-white border border-[#DCE5DE] rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-4 h-4 text-[#155E3A]" />
            <h2 className="text-base font-semibold text-[#112619]">Recorded Height & Leaf Count Timeline</h2>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8EFEA" />
                <XAxis dataKey="date" tick={{ fill: '#5A6E61', fontSize: 12 }} />
                <YAxis tick={{ fill: '#5A6E61', fontSize: 12 }} />
                <Tooltip />
                <Line type="monotone" dataKey="height" name="Height (cm)" stroke="#155E3A" strokeWidth={2} />
                <Line type="monotone" dataKey="leaves" name="Leaf Count" stroke="#0284C7" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* Timeline Gallery */}
      <section className="bg-white border border-[#DCE5DE] rounded-2xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#112619]">Logged Growth Photographs ({plantEntries.length})</h2>
        {plantEntries.length === 0 ? (
          <p className="text-xs text-[#5A6E61] py-6 text-center">No growth snapshots logged yet for this selection.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {plantEntries.map((entry) => (
              <div key={entry.id} className="border border-[#E5EDE7] rounded-xl overflow-hidden">
                <div className="aspect-[4/3] bg-[#EAF2EC]">
                  <BotanicalImage src={entry.image_url} alt={entry.plant_name || 'Growth photo'} />
                </div>
                <div className="p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[#112619] truncate">{entry.plant_name}</p>
                    <span className="text-xs font-mono-nums text-[#155E3A]">{entry.captured_at}</span>
                  </div>
                  <p className="text-xs text-[#5A6E61] font-mono-nums">
                    {entry.height_cm ? `${entry.height_cm} cm` : 'Visual photo'}
                    {entry.leaf_count ? ` · ${entry.leaf_count} leaves` : ''}
                  </p>
                  {entry.notes && <p className="text-xs text-[#344E3D] line-clamp-2">{entry.notes}</p>}
                  <div className="pt-1 flex justify-end">
                    <button
                      type="button"
                      onClick={async () => {
                        await api.deleteGrowthEntry(entry.id);
                        onDataChanged();
                      }}
                      className="text-xs text-[#7C9083] hover:text-[#B91C1C] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
