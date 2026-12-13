import { AlertCircle, Droplets, Edit2, Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { api } from '../lib/api';
import type { CareLog, Language, PlantAnalysisRecord, PlantRecord } from '../types';
import { BotanicalImage } from './BotanicalImage';

interface MyPlantsViewProps {
  language: Language;
  plants: PlantRecord[];
  careLogs: CareLog[];
  analyses: PlantAnalysisRecord[];
  onDataChanged: () => void;
}

const HEALTH_OPTIONS: PlantRecord['health_status'][] = [
  'Healthy',
  'Needs Attention',
  'Under Screening',
  'Recovering',
];

const CATEGORY_OPTIONS = [
  'Indoor',
  'Outdoor',
  'Flowering',
  'Medicinal',
  'Vegetable',
  'Fruit',
  'Agricultural Crop',
];

export function MyPlantsView({
  language,
  plants,
  careLogs,
  analyses,
  onDataChanged,
}: MyPlantsViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<PlantRecord | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(plants[0]?.id ?? null);
  const [name, setName] = useState('');
  const [scientificName, setScientificName] = useState('');
  const [category, setCategory] = useState('Indoor');
  const [locationType, setLocationType] = useState('Balcony / Window');
  const [sunlight, setSunlight] = useState('Bright indirect light');
  const [soilType, setSoilType] = useState('Well-draining potting mix');
  const [waterFreq, setWaterFreq] = useState('4');
  const [healthStatus, setHealthStatus] = useState<PlantRecord['health_status']>('Healthy');
  const [notes, setNotes] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activePlant = plants.find((p) => p.id === selectedId) || plants[0] || null;
  const activeLogs = activePlant ? careLogs.filter((l) => l.plant_id === activePlant.id).slice(0, 8) : [];
  const activeAnalyses = activePlant
    ? analyses.filter((a) => a.plant_id === activePlant.id).slice(0, 5)
    : [];

  function openCreateForm() {
    setEditing(null);
    setName('');
    setScientificName('');
    setCategory('Indoor');
    setLocationType('Home Garden');
    setSunlight('Bright indirect light');
    setSoilType('Well-draining potting mix');
    setWaterFreq('4');
    setHealthStatus('Healthy');
    setNotes('');
    setImageFile(null);
    setError(null);
    setShowForm(true);
  }

  function openEditForm(plant: PlantRecord) {
    setEditing(plant);
    setName(plant.name);
    setScientificName(plant.scientific_name);
    setCategory(plant.category);
    setLocationType(plant.location_type);
    setSunlight(plant.sunlight);
    setSoilType(plant.soil_type);
    setWaterFreq(String(plant.watering_frequency_days));
    setHealthStatus(plant.health_status);
    setNotes(plant.notes);
    setImageFile(null);
    setError(null);
    setShowForm(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError('Plant name is required.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append('name', name.trim());
      fd.append('scientific_name', scientificName.trim());
      fd.append('category', category);
      fd.append('location_type', locationType.trim());
      fd.append('sunlight', sunlight.trim());
      fd.append('soil_type', soilType.trim());
      fd.append('watering_frequency_days', waterFreq);
      fd.append('health_status', healthStatus);
      fd.append('notes', notes.trim());
      if (imageFile) fd.append('image', imageFile);

      if (editing) {
        await api.updatePlant(editing.id, fd);
      } else {
        const res = await api.createPlant(fd);
        setSelectedId(res.plant.id);
      }
      setShowForm(false);
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save plant.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(plant: PlantRecord) {
    await api.deletePlant(plant.id);
    if (selectedId === plant.id) setSelectedId(null);
    onDataChanged();
  }

  async function handleQuickWater(plant: PlantRecord) {
    await api.logPlantCare(plant.id, {
      action_type: 'Watering',
      notes: 'Quick watering logged from My Plants',
      soil_moisture: 'Freshly watered',
    });
    onDataChanged();
  }

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-[#112619]">
            {language === 'te' ? 'నా మొక్కల సేకరణ' : 'My Plants Collection'}
          </h1>
          <p className="text-xs text-[#5A6E61] mt-0.5">
            {plants.length} saved plants with persistent watering schedules, notes, and screening history.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#155E3A] text-white text-sm font-medium hover:bg-[#104A2D] whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{language === 'te' ? 'కొత్త మొక్క జోడించు' : 'Add Plant'}</span>
        </button>
      </div>

      {/* Add / Edit Inline Drawer Panel */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-[#155E3A]/35 rounded-2xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#112619]">
              {editing ? `Edit ${editing.name}` : 'Add a New Plant to Your Collection'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1 text-[#5A6E61] hover:text-[#112619] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4A5E51] mb-1">Plant Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Balcony Curry Leaf"
                className="w-full px-3.5 py-2 rounded-xl bg-[#F7FAF8] border border-[#DCE5DE] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5E51] mb-1">Scientific Name</label>
              <input
                type="text"
                value={scientificName}
                onChange={(e) => setScientificName(e.target.value)}
                placeholder="e.g., Murraya koenigii"
                className="w-full px-3.5 py-2 rounded-xl bg-[#F7FAF8] border border-[#DCE5DE] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5E51] mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-[#F7FAF8] border border-[#DCE5DE] text-sm"
              >
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5E51] mb-1">Location</label>
              <input
                type="text"
                value={locationType}
                onChange={(e) => setLocationType(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-[#F7FAF8] border border-[#DCE5DE] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5E51] mb-1">Sunlight</label>
              <input
                type="text"
                value={sunlight}
                onChange={(e) => setSunlight(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-[#F7FAF8] border border-[#DCE5DE] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5E51] mb-1">Soil Type</label>
              <input
                type="text"
                value={soilType}
                onChange={(e) => setSoilType(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-[#F7FAF8] border border-[#DCE5DE] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5E51] mb-1">Water Every (Days)</label>
              <input
                type="number"
                min={1}
                max={60}
                value={waterFreq}
                onChange={(e) => setWaterFreq(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-[#F7FAF8] border border-[#DCE5DE] text-sm font-mono-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5E51] mb-1">Health Status</label>
              <select
                value={healthStatus}
                onChange={(e) => setHealthStatus(e.target.value as PlantRecord['health_status'])}
                className="w-full px-3.5 py-2 rounded-xl bg-[#F7FAF8] border border-[#DCE5DE] text-sm"
              >
                {HEALTH_OPTIONS.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5E51] mb-1">Plant Photo (Optional)</label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                className="w-full text-xs text-[#4A5E51] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-[#EFF5F0] file:text-[#155E3A] file:font-medium"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4A5E51] mb-1">Care Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-[#F7FAF8] border border-[#DCE5DE] text-sm"
            />
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-xl border border-[#DCE5DE] text-xs font-medium text-[#4A5E51] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-[#155E3A] text-white text-xs font-medium hover:bg-[#104A2D] disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Saving...' : editing ? 'Update Plant' : 'Save Plant'}
            </button>
          </div>
        </form>
      )}

      {/* Main Split: Cards Grid + Detail Inspector */}
      {plants.length === 0 ? (
        <div className="bg-white border border-[#DCE5DE] rounded-2xl p-12 text-center space-y-3">
          <p className="text-base font-semibold text-[#112619]">Your Plant Collection is Empty</p>
          <p className="text-xs text-[#5A6E61] max-w-md mx-auto">
            Add your houseplants, balcony vegetables, or garden crops to track watering, health status, and AI screening history.
          </p>
          <button
            type="button"
            onClick={openCreateForm}
            className="px-5 py-2.5 rounded-xl bg-[#155E3A] text-white text-xs font-medium cursor-pointer"
          >
            Add First Plant
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {plants.map((plant) => {
              const selected = activePlant?.id === plant.id;
              return (
                <div
                  key={plant.id}
                  onClick={() => setSelectedId(plant.id)}
                  className={`bg-white rounded-2xl overflow-hidden border transition-colors cursor-pointer ${
                    selected ? 'border-[#155E3A] ring-2 ring-[#155E3A]/15' : 'border-[#DCE5DE] hover:border-[#9EB5A5]'
                  }`}
                >
                  <div className="aspect-[4/3] bg-[#EAF2EC]">
                    <BotanicalImage src={plant.image_url} alt={plant.name} fallbackLabel={plant.name} />
                  </div>
                  <div className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-[#112619] truncate">{plant.name}</h3>
                        <p className="text-xs text-[#5A6E61] truncate">
                          {plant.category} · {plant.health_status}
                        </p>
                      </div>
                      <span className="text-[11px] font-mono-nums text-[#155E3A] shrink-0">
                        {plant.watering_frequency_days}d
                      </span>
                    </div>

                    <p className="text-xs text-[#4A5E51] line-clamp-2">{plant.notes || plant.soil_moisture_note}</p>

                    <div className="pt-2 border-t border-[#EEF3EF] flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleQuickWater(plant);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#155E3A] hover:underline cursor-pointer"
                      >
                        <Droplets className="w-3.5 h-3.5" />
                        <span>Water Now</span>
                      </button>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          aria-label={`Edit ${plant.name}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditForm(plant);
                          }}
                          className="p-1.5 text-[#5A6E61] hover:text-[#112619] cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${plant.name}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(plant);
                          }}
                          className="p-1.5 text-[#5A6E61] hover:text-[#B91C1C] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Detailed Plant Dossier */}
          {activePlant && (
            <aside className="lg:col-span-5 bg-white border border-[#DCE5DE] rounded-2xl p-6 space-y-5">
              <div className="pb-4 border-b border-[#E8EFEA]">
                <p className="text-xs text-[#5A6E61]">
                  {activePlant.category} · {activePlant.location_type}
                </p>
                <h2 className="text-xl font-semibold text-[#112619] mt-0.5">{activePlant.name}</h2>
                {activePlant.scientific_name && (
                  <p className="text-xs italic text-[#4A5E51]">{activePlant.scientific_name}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-[#F7FAF8] border border-[#E5EDE7]">
                  <p className="text-[#5A6E61]">Health Status</p>
                  <p className="font-semibold text-[#112619] mt-0.5">{activePlant.health_status}</p>
                </div>
                <div className="p-3 rounded-xl bg-[#F7FAF8] border border-[#E5EDE7]">
                  <p className="text-[#5A6E61]">Watering Cycle</p>
                  <p className="font-semibold text-[#112619] font-mono-nums mt-0.5">
                    Every {activePlant.watering_frequency_days} days
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-[#F7FAF8] border border-[#E5EDE7]">
                  <p className="text-[#5A6E61]">Sunlight</p>
                  <p className="font-medium text-[#112619] mt-0.5">{activePlant.sunlight}</p>
                </div>
                <div className="p-3 rounded-xl bg-[#F7FAF8] border border-[#E5EDE7]">
                  <p className="text-[#5A6E61]">Soil Mix</p>
                  <p className="font-medium text-[#112619] mt-0.5">{activePlant.soil_type}</p>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-[#112619] mb-2">Recent Care History</h3>
                {activeLogs.length === 0 ? (
                  <p className="text-xs text-[#6B7F72]">No care logs recorded for this plant yet.</p>
                ) : (
                  <ul className="divide-y divide-[#EEF3EF] text-xs">
                    {activeLogs.map((log) => (
                      <li key={log.id} className="py-2 flex items-center justify-between gap-2">
                        <span className="text-[#233D2D] truncate">
                          {log.action_type} — {log.soil_moisture || log.notes}
                        </span>
                        <span className="font-mono-nums text-[#6B7F72] shrink-0">
                          {new Date(log.performed_at).toLocaleDateString()}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <h3 className="text-xs font-semibold text-[#112619] mb-2">Linked AI Screenings</h3>
                {activeAnalyses.length === 0 ? (
                  <p className="text-xs text-[#6B7F72]">
                    No linked screenings yet. Select this plant in Disease Detection to attach screenings here.
                  </p>
                ) : (
                  <ul className="space-y-2 text-xs">
                    {activeAnalyses.map((a) => (
                      <li key={a.id} className="p-2.5 rounded-lg bg-[#F7FAF8] border border-[#E5EDE7]">
                        <p className="font-medium text-[#132A1C]">{a.summary}</p>
                        <p className="text-[#6B7F72] mt-0.5">
                          {a.analysis_type} · {a.confidence_level} · {new Date(a.created_at).toLocaleDateString()}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </aside>
          )}
        </div>
      )}
    </div>
  );
}
