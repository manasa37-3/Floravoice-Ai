import { AlertCircle, Check, Droplets, Loader2, Sparkles, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { api } from '../lib/api';
import { speakText } from '../lib/speech';
import type { CareLog, Language, PlantRecord, WateringAdviceResult } from '../types';

interface WateringAssistantViewProps {
  language: Language;
  ttsEngine: 'gemini' | 'browser';
  climate: string;
  plants: PlantRecord[];
  careLogs: CareLog[];
  onDataChanged: () => void;
}

export function WateringAssistantView({
  language,
  ttsEngine,
  climate,
  plants,
  careLogs,
  onDataChanged,
}: WateringAssistantViewProps) {
  const [selectedPlantId, setSelectedPlantId] = useState<string>(plants[0] ? String(plants[0].id) : '');
  const [customPlantName, setCustomPlantName] = useState('');
  const [soilMoisture, setSoilMoisture] = useState('Top 1–2 inches feel dry');
  const [climateInput, setClimateInput] = useState(climate);
  const [amountMl, setAmountMl] = useState('350');
  const [customFreq, setCustomFreq] = useState('');
  const [loggingId, setLoggingId] = useState<number | null>(null);
  const [loggedSuccessId, setLoggedSuccessId] = useState<number | null>(null);
  const [adviceLoading, setAdviceLoading] = useState(false);
  const [advice, setAdvice] = useState<WateringAdviceResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const wateringLogs = careLogs.filter((l) => l.action_type === 'Watering').slice(0, 12);

  async function handleLogWatering(plant: PlantRecord) {
    setLoggingId(plant.id);
    setError(null);
    try {
      await api.logPlantCare(plant.id, {
        action_type: 'Watering',
        notes: 'Logged via Smart Watering Assistant',
        soil_moisture: soilMoisture,
        amount_ml: Number(amountMl) || null,
        watering_frequency_days: Number(customFreq) || plant.watering_frequency_days,
      });
      setLoggedSuccessId(plant.id);
      setTimeout(() => setLoggedSuccessId(null), 2200);
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to log watering.');
    } finally {
      setLoggingId(null);
    }
  }

  async function handleGenerateAdvice() {
    const selectedPlant = plants.find((p) => String(p.id) === selectedPlantId);
    const plantName = customPlantName.trim() || selectedPlant?.name || '';
    if (!plantName) {
      setError('Select a saved plant or type a plant name to get tailored watering guidance.');
      return;
    }

    setError(null);
    setAdviceLoading(true);
    try {
      const res = await api.getWateringAdvice({
        plantName,
        category: selectedPlant?.category || 'Garden Plant',
        soilType: selectedPlant?.soil_type || 'Well-draining loamy soil',
        soilMoisture,
        climate: climateInput,
        lastWatered: selectedPlant?.last_watered_at
          ? new Date(selectedPlant.last_watered_at).toLocaleDateString()
          : 'Not recorded',
        language,
      });
      setAdvice(res.advice);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not fetch smart watering recommendation.');
    } finally {
      setAdviceLoading(false);
    }
  }

  async function handleApplyScheduleToPlant() {
    const selectedPlant = plants.find((p) => String(p.id) === selectedPlantId);
    if (!selectedPlant || !advice) return;
    const fd = new FormData();
    fd.append('watering_frequency_days', String(advice.recommendedFrequencyDays));
    fd.append('soil_moisture_note', soilMoisture);
    await api.updatePlant(selectedPlant.id, fd);
    onDataChanged();
  }

  return (
    <div className="space-y-6">
      {/* Plant Watering Schedule Table */}
      <section className="bg-white border border-[#DCE5DE] rounded-2xl overflow-hidden">
        <div className="px-6 py-5 border-b border-[#E8EFEA] flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-[#112619]">
              {language === 'te' ? 'స్మార్ట్ నీటిపారుదల సహాయకుడు' : 'Smart Watering Assistant'}
            </h1>
            <p className="text-xs text-[#5A6E61] mt-0.5">
              {language === 'te'
                ? 'ప్రతి మొక్క జాతి, నేల తేమ మరియు వాతావరణం ఆధారంగా ప్రత్యేక నీటి షెడ్యూల్.'
                : 'Species-specific watering schedules adapted to soil moisture and local climate.'}
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <label className="text-[#5A6E61]" htmlFor="default-water-ml">
              Quick log volume (mL):
            </label>
            <input
              id="default-water-ml"
              type="number"
              min={50}
              max={5000}
              value={amountMl}
              onChange={(e) => setAmountMl(e.target.value)}
              className="w-20 px-2.5 py-1.5 rounded-lg bg-[#F7FAF8] border border-[#DCE5DE] font-mono-nums text-xs text-[#132A1C]"
            />
          </div>
        </div>

        {plants.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#5A6E61]">
            Add plants in My Plants to track individualized watering schedules and history.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E8EFEA] bg-[#F8FBF9] text-xs font-medium text-[#556B5D]">
                  <th className="py-3 px-6">Plant</th>
                  <th className="py-3 px-4">Interval</th>
                  <th className="py-3 px-4">Last Watered</th>
                  <th className="py-3 px-4">Next Due</th>
                  <th className="py-3 px-4">Soil Moisture Note</th>
                  <th className="py-3 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3EF] text-sm">
                {plants.map((plant) => {
                  const isDue =
                    plant.next_watering_at && new Date(plant.next_watering_at).getTime() <= Date.now();
                  return (
                    <tr key={plant.id} className="hover:bg-[#FAFCFA]">
                      <td className="py-3.5 px-6">
                        <p className="font-medium text-[#112619]">{plant.name}</p>
                        <p className="text-xs text-[#647A6C]">{plant.category} · {plant.soil_type}</p>
                      </td>
                      <td className="py-3.5 px-4 font-mono-nums text-xs text-[#233D2D]">
                        Every {plant.watering_frequency_days} days
                      </td>
                      <td className="py-3.5 px-4 font-mono-nums text-xs text-[#556B5D]">
                        {plant.last_watered_at
                          ? new Date(plant.last_watered_at).toLocaleDateString()
                          : 'Not yet'}
                      </td>
                      <td className="py-3.5 px-4 font-mono-nums text-xs">
                        <span className={isDue ? 'text-[#B45309] font-semibold' : 'text-[#166534]'}>
                          {plant.next_watering_at
                            ? new Date(plant.next_watering_at).toLocaleDateString()
                            : 'Scheduled'}
                          {isDue ? ' (Due)' : ''}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#4A5E51] max-w-[220px] truncate">
                        {plant.soil_moisture_note}
                      </td>
                      <td className="py-3.5 px-6 text-right">
                        <button
                          type="button"
                          disabled={loggingId === plant.id}
                          onClick={() => handleLogWatering(plant)}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                            loggedSuccessId === plant.id
                              ? 'bg-[#DCFCE7] text-[#166534]'
                              : 'bg-[#155E3A] text-white hover:bg-[#104A2D]'
                          }`}
                        >
                          {loggedSuccessId === plant.id ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Watered</span>
                            </>
                          ) : (
                            <>
                              <Droplets className="w-3.5 h-3.5" />
                              <span>{loggingId === plant.id ? 'Saving...' : 'Mark Watered'}</span>
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* AI Adaptive Watering Advisor + Watering History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-white border border-[#DCE5DE] rounded-2xl p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-[#112619]">
              {language === 'te' ? 'ఏఐ అనుకూల నీటిపారుదల సలహా' : 'AI Adaptive Watering Advisor'}
            </h2>
            <p className="text-xs text-[#5A6E61] mt-0.5">
              Calculate tailored watering frequency based on species, soil feel, and current weather.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4A5E51] mb-1">Saved Plant</label>
              <select
                value={selectedPlantId}
                onChange={(e) => setSelectedPlantId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#F7FAF8] border border-[#DCE5DE] text-sm text-[#132A1C]"
              >
                <option value="">Custom plant below</option>
                {plants.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5E51] mb-1">Or Enter Any Plant Name</label>
              <input
                type="text"
                value={customPlantName}
                onChange={(e) => setCustomPlantName(e.target.value)}
                placeholder="e.g., Hibiscus, Rose, Paddy"
                className="w-full px-3 py-2.5 rounded-xl bg-[#F7FAF8] border border-[#DCE5DE] text-sm text-[#132A1C]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5E51] mb-1">Current Soil Moisture Feel</label>
              <select
                value={soilMoisture}
                onChange={(e) => setSoilMoisture(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#F7FAF8] border border-[#DCE5DE] text-sm text-[#132A1C]"
              >
                <option value="Bone dry and pulling away from pot edges">Bone dry / cracked</option>
                <option value="Top 1–2 inches feel dry">Top 1–2 inches feel dry</option>
                <option value="Slightly damp just below surface">Slightly damp below surface</option>
                <option value="Wet and heavy after rain or watering">Wet / heavy moisture</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5E51] mb-1">Climate & Season Context</label>
              <input
                type="text"
                value={climateInput}
                onChange={(e) => setClimateInput(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#F7FAF8] border border-[#DCE5DE] text-sm text-[#132A1C]"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <input
              type="number"
              min={1}
              max={45}
              value={customFreq}
              onChange={(e) => setCustomFreq(e.target.value)}
              placeholder="Optional custom interval (days)"
              className="w-56 px-3 py-2 rounded-xl bg-[#F7FAF8] border border-[#DCE5DE] text-xs font-mono-nums text-[#132A1C]"
            />
            <button
              type="button"
              disabled={adviceLoading}
              onClick={handleGenerateAdvice}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#155E3A] text-white text-sm font-medium hover:bg-[#104A2D] disabled:opacity-50 whitespace-nowrap cursor-pointer"
            >
              {adviceLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>{adviceLoading ? 'Calculating...' : 'Generate Watering Plan'}</span>
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {advice && (
            <div className="pt-4 border-t border-[#E8EFEA] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-[#5A6E61]">Recommended Interval</p>
                  <p className="text-xl font-semibold text-[#112619] font-mono-nums">
                    Every {advice.recommendedFrequencyDays} days
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      speakText({ text: advice.spokenSummary, language, engine: ttsEngine })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D4E0D7] text-xs font-medium text-[#132A1C] hover:bg-[#EFF5F0] cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Speak</span>
                  </button>
                  {selectedPlantId && (
                    <button
                      type="button"
                      onClick={handleApplyScheduleToPlant}
                      className="px-3.5 py-1.5 rounded-lg bg-[#EFF6F1] text-[#155E3A] text-xs font-medium hover:bg-[#DFEFE4] cursor-pointer"
                    >
                      Apply to Selected Plant
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-[#FAFCFA] border border-[#E6EEE8]">
                  <p className="font-semibold text-[#155E3A]">Volume & Technique</p>
                  <p className="mt-1 text-[#2B4635] leading-relaxed">{advice.waterAmountGuidance}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#FAFCFA] border border-[#E6EEE8]">
                  <p className="font-semibold text-[#155E3A]">Soil Check Method</p>
                  <p className="mt-1 text-[#2B4635] leading-relaxed">{advice.soilCheckMethod}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#FAFCFA] border border-[#E6EEE8]">
                  <p className="font-semibold text-[#155E3A]">Climate Adjustment</p>
                  <p className="mt-1 text-[#2B4635] leading-relaxed">{advice.climateAdjustment}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#FAFCFA] border border-[#E6EEE8]">
                  <p className="font-semibold text-[#155E3A]">Immediate Next Step</p>
                  <p className="mt-1 text-[#2B4635] leading-relaxed">{advice.nextAction}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <p className="font-semibold text-[#92400E]">Overwatering Warning Signs</p>
                  <ul className="mt-1 list-disc list-inside text-[#4A5E51] space-y-0.5">
                    {advice.overwateringSigns.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="font-semibold text-[#155E3A]">Underwatering Signs</p>
                  <ul className="mt-1 list-disc list-inside text-[#4A5E51] space-y-0.5">
                    {advice.underwateringSigns.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Watering History */}
        <section className="lg:col-span-5 bg-white border border-[#DCE5DE] rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#112619]">Recent Watering History</h2>
          {wateringLogs.length === 0 ? (
            <p className="text-xs text-[#5A6E61] py-6 text-center">No watering events logged yet.</p>
          ) : (
            <ul className="divide-y divide-[#EEF3EF]">
              {wateringLogs.map((log) => (
                <li key={log.id} className="py-3 flex items-start justify-between gap-3 text-xs">
                  <div>
                    <p className="font-medium text-[#132A1C]">{log.plant_name || `Plant #${log.plant_id}`}</p>
                    <p className="text-[#5A6E61] mt-0.5">
                      {log.soil_moisture || log.notes}
                    </p>
                  </div>
                  <div className="text-right font-mono-nums shrink-0 text-[#5A6E61]">
                    {log.amount_ml ? <p className="text-[#155E3A] font-medium">{log.amount_ml} mL</p> : null}
                    <p>{new Date(log.performed_at).toLocaleDateString()}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
