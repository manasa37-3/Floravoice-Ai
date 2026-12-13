import { AlertCircle, AlertTriangle, Loader2, Sprout, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { api } from '../lib/api';
import { speakText } from '../lib/speech';
import type { FertilizerAdviceResult, Language, PlantRecord } from '../types';

interface FertilizerGuideViewProps {
  language: Language;
  ttsEngine: 'gemini' | 'browser';
  plants: PlantRecord[];
}

const DEFICIENCY_MATRIX = [
  {
    nutrient: 'Nitrogen (N)',
    visualCue: 'Uniform pale yellowing starting on older lower leaves; slow stunted stems.',
    organicSupport: 'Well-rotted vermicompost, aged cow dung manure, or diluted compost tea.',
  },
  {
    nutrient: 'Iron (Fe)',
    visualCue: 'Yellowing between green veins (interveinal chlorosis) on brand-new young leaves.',
    organicSupport: 'Rich leaf-mold compost to gently buffer alkaline soil; avoid soggy overwatered roots.',
  },
  {
    nutrient: 'Potassium (K)',
    visualCue: 'Scorched brown leaf margins, weak flower stems, or poor fruit taste/sizing.',
    organicSupport: 'Banana peel compost/tea, seaweed extract, or wood ash used very sparingly.',
  },
  {
    nutrient: 'Calcium (Ca)',
    visualCue: 'Dark sunken bottoms on developing tomato/chili fruit (blossom-end rot) or curled new tips.',
    organicSupport: 'Keep watering deeply consistent first; amend soil with finely powdered eggshells or compost.',
  },
  {
    nutrient: 'Magnesium (Mg)',
    visualCue: 'Yellowing between veins on older mature leaves while veins remain green.',
    organicSupport: 'Compost enriched with organic matter and balanced trace-mineral seaweed tonic.',
  },
];

export function FertilizerGuideView({ language, ttsEngine, plants }: FertilizerGuideViewProps) {
  const [plantName, setPlantName] = useState(plants[0]?.name || 'Tomato');
  const [growthStage, setGrowthStage] = useState('Flowering & Fruiting');
  const [soilType, setSoilType] = useState('Loamy potting mix');
  const [symptoms, setSymptoms] = useState('');
  const [loading, setLoading] = useState(false);
  const [advice, setAdvice] = useState<FertilizerAdviceResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleGenerate() {
    if (!plantName.trim()) {
      setError('Please enter or select a plant name.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await api.getFertilizerAdvice({
        plantName,
        growthStage,
        soilType,
        symptoms,
        language,
      });
      setAdvice(res.advice);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not fetch fertilizer guidance.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Safety Banner */}
      <div className="p-4 rounded-xl bg-[#F7FAF8] border border-[#D4E2D8] flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5" />
        <p className="text-xs text-[#344E3D] leading-relaxed">
          <span className="font-semibold text-[#112619]">Safe Nutrition Guidance: </span>
          PlantCare AI emphasizes organic compost, vermicompost, and soil health first. For agricultural fields requiring synthetic inputs, always obtain a local soil test and follow certified extension dosage sheets rather than guessing chemical quantities.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form */}
        <section className="lg:col-span-5 bg-white border border-[#DCE5DE] rounded-2xl p-6 space-y-4">
          <div>
            <h1 className="text-xl font-semibold text-[#112619]">
              {language === 'te' ? 'ఎరువుల మార్గదర్శి' : 'Organic Fertilizer & Nutrition Guide'}
            </h1>
            <p className="text-xs text-[#5A6E61] mt-1">
              Receive growth-stage-based organic compost and nutrient recommendations.
            </p>
          </div>

          {plants.length > 0 && (
            <div>
              <label className="block text-xs font-medium text-[#4A5E51] mb-1">Quick Pick Saved Plant</label>
              <div className="flex flex-wrap gap-1.5">
                {plants.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setPlantName(p.name);
                      setSoilType(p.soil_type || 'Loamy soil');
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                      plantName === p.name
                        ? 'bg-[#155E3A] text-white'
                        : 'bg-[#F2F6F3] text-[#354E3E] hover:bg-[#E4EFE7]'
                    }`}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#4A5E51] mb-1">Plant Name</label>
            <input
              type="text"
              value={plantName}
              onChange={(e) => setPlantName(e.target.value)}
              placeholder="e.g., Tomato, Rose, Curry Leaf, Paddy"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7FAF8] border border-[#DCE5DE] text-sm text-[#132A1C]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#4A5E51] mb-1">Growth Stage</label>
              <select
                value={growthStage}
                onChange={(e) => setGrowthStage(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#F7FAF8] border border-[#DCE5DE] text-sm text-[#132A1C]"
              >
                <option value="Seedling / Newly Potted">Seedling / Newly Potted</option>
                <option value="Vegetative Leaf Growth">Vegetative Leaf Growth</option>
                <option value="Flowering & Fruiting">Flowering & Fruiting</option>
                <option value="Dormant / Post-Harvest Recovery">Dormant / Recovery</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5E51] mb-1">Soil Type</label>
              <input
                type="text"
                value={soilType}
                onChange={(e) => setSoilType(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#F7FAF8] border border-[#DCE5DE] text-sm text-[#132A1C]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4A5E51] mb-1">
              Observed Leaf / Growth Symptoms (Optional)
            </label>
            <textarea
              rows={2}
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              placeholder="e.g., Pale lower leaves, slow bud formation, curling leaf tips..."
              className="w-full px-3.5 py-2 rounded-xl bg-[#F7FAF8] border border-[#DCE5DE] text-sm text-[#132A1C]"
            />
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={handleGenerate}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#155E3A] text-white text-sm font-medium hover:bg-[#104A2D] disabled:opacity-50 cursor-pointer"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sprout className="w-4 h-4" />}
            <span>{loading ? 'Preparing Organic Plan...' : 'Get Fertilizer Recommendation'}</span>
          </button>
        </section>

        {/* AI Recommendation Card */}
        <section className="lg:col-span-7 bg-white border border-[#DCE5DE] rounded-2xl p-6 min-h-[420px]">
          {loading ? (
            <div className="py-16 text-center space-y-2">
              <Loader2 className="w-7 h-7 animate-spin text-[#155E3A] mx-auto" />
              <p className="text-sm text-[#5A6E61]">Building safe growth-stage nutrition plan...</p>
            </div>
          ) : !advice ? (
            <div className="py-16 text-center max-w-md mx-auto space-y-2">
              <Sprout className="w-8 h-8 text-[#96B09F] mx-auto" />
              <h2 className="text-base font-semibold text-[#132A1C]">Tailored Organic Nutrition Plan</h2>
              <p className="text-xs text-[#5A6E61] leading-relaxed">
                Select a plant and growth stage to receive organic fertilizer options, compost preparation tips, and safe application guidance.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E8EFEA]">
                <div>
                  <p className="text-xs text-[#5A6E61]">{growthStage} · {soilType}</p>
                  <h2 className="text-xl font-semibold text-[#112619] mt-0.5">{plantName} Nutrition Plan</h2>
                </div>
                <button
                  type="button"
                  onClick={() => speakText({ text: advice.spokenSummary, language, engine: ttsEngine })}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D4E0D7] text-xs font-medium text-[#132A1C] hover:bg-[#EFF5F0] cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Speak</span>
                </button>
              </div>

              <p className="text-sm text-[#243E2E] leading-relaxed">{advice.plantSummary}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-[#FAFCFA] border border-[#E6EEE8]">
                  <h3 className="text-xs font-semibold text-[#155E3A]">Recommended Organic Options</h3>
                  <ul className="mt-2 list-disc list-inside space-y-1 text-xs text-[#2B4635]">
                    {advice.organicOptions.map((o, i) => (
                      <li key={i}>{o}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-[#FAFCFA] border border-[#E6EEE8]">
                  <h3 className="text-xs font-semibold text-[#155E3A]">Compost & Soil Biology</h3>
                  <p className="mt-2 text-xs text-[#2B4635] leading-relaxed">{advice.compostGuidance}</p>
                </div>

                <div className="p-4 rounded-xl bg-[#FAFCFA] border border-[#E6EEE8]">
                  <h3 className="text-xs font-semibold text-[#155E3A]">Growth-Stage Plan</h3>
                  <p className="mt-2 text-xs text-[#2B4635] leading-relaxed">{advice.growthStagePlan}</p>
                </div>

                <div className="p-4 rounded-xl bg-[#FAFCFA] border border-[#E6EEE8]">
                  <h3 className="text-xs font-semibold text-[#155E3A]">Safe Application Method</h3>
                  <p className="mt-2 text-xs text-[#2B4635] leading-relaxed">{advice.applicationGuidance}</p>
                </div>
              </div>

              {advice.nutrientDeficiencyNotes.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-[#112619]">Nutrient Deficiency Checks</h3>
                  <ul className="mt-1.5 list-disc list-inside space-y-1 text-xs text-[#344E3D]">
                    {advice.nutrientDeficiencyNotes.map((n, i) => (
                      <li key={i}>{n}</li>
                    ))}
                  </ul>
                </div>
              )}

              <p className="text-xs text-[#92400E] bg-[#FFFBEB] border border-[#FDE68A] rounded-xl p-3">
                {advice.safetyCaution}
              </p>
            </div>
          )}
        </section>
      </div>

      {/* Nutrient Deficiency Quick Reference Table */}
      <section className="bg-white border border-[#DCE5DE] rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E8EFEA]">
          <h2 className="text-base font-semibold text-[#112619]">Common Nutrient Deficiency Visual Reference</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FBF9] border-b border-[#E8EFEA] text-xs font-medium text-[#556B5D]">
                <th className="py-3 px-6">Nutrient</th>
                <th className="py-3 px-4">Typical Visual Cue</th>
                <th className="py-3 px-6">Safe Organic Support</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF3EF] text-xs">
              {DEFICIENCY_MATRIX.map((row) => (
                <tr key={row.nutrient}>
                  <td className="py-3.5 px-6 font-semibold text-[#112619] whitespace-nowrap">{row.nutrient}</td>
                  <td className="py-3.5 px-4 text-[#344E3D]">{row.visualCue}</td>
                  <td className="py-3.5 px-6 text-[#155E3A]">{row.organicSupport}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
