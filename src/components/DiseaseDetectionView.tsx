import {
  AlertCircle,
  AlertTriangle,
  Loader2,
  ShieldAlert,
  Square,
  Stethoscope,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { speakText, stopAllSpeech } from '../lib/speech';
import type {
  DiseaseScreeningResult,
  Language,
  PlantAnalysisRecord,
  PlantRecord,
} from '../types';
import { BotanicalImage } from './BotanicalImage';

interface DiseaseDetectionViewProps {
  language: Language;
  ttsEngine: 'gemini' | 'browser';
  plants: PlantRecord[];
  history: PlantAnalysisRecord[];
  onDataChanged: () => void;
  onConsultDoctor: (prefillQuestion: string) => void;
}

export function DiseaseDetectionView({
  language,
  ttsEngine,
  plants,
  history,
  onDataChanged,
  onConsultDoctor,
}: DiseaseDetectionViewProps) {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [selectedPlantId, setSelectedPlantId] = useState<string>('');
  const [plantNameHint, setPlantNameHint] = useState('');
  const [symptomNotes, setSymptomNotes] = useState('');
  const [screening, setScreening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DiseaseScreeningResult | null>(null);
  const [speaking, setSpeaking] = useState(false);

  const diseaseHistory = history.filter((a) => a.analysis_type === 'disease');

  useEffect(() => {
    return () => stopAllSpeech();
  }, []);

  function selectFile(chosen: File) {
    setError(null);
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(chosen.type)) {
      setError('Unsupported image format. Please upload a JPG, PNG, or WebP leaf photograph.');
      return;
    }
    if (chosen.size > 6 * 1024 * 1024) {
      setError('Image exceeds 6 MB. Please upload a smaller photograph.');
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(chosen);
    setPreviewUrl(URL.createObjectURL(chosen));
    setResult(null);
  }

  async function handleRunScreening() {
    if (!file) {
      setError('Please upload a leaf photograph to screen.');
      return;
    }
    setError(null);
    setScreening(true);
    try {
      const linkedPlant = plants.find((p) => String(p.id) === selectedPlantId);
      const effectiveHint = plantNameHint.trim() || linkedPlant?.name || '';
      const res = await api.screenDisease(
        file,
        language,
        effectiveHint,
        symptomNotes,
        linkedPlant ? linkedPlant.id : null
      );
      setResult(res.result);
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Disease screening failed.');
    } finally {
      setScreening(false);
    }
  }

  async function handleSpeak() {
    if (!result) return;
    if (speaking) {
      stopAllSpeech();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    try {
      await speakText({
        text: result.spokenSummary || `${result.possibleCondition}. ${result.explanation}`,
        language,
        engine: ttsEngine,
        onStart: () => setSpeaking(true),
        onEnd: () => setSpeaking(false),
      });
    } catch {
      setSpeaking(false);
    }
  }

  function severityStyle(severity: DiseaseScreeningResult['severity']) {
    if (severity === 'High') return 'text-[#991B1B] bg-[#FEF2F2] border-[#FECACA]';
    if (severity === 'Moderate') return 'text-[#92400E] bg-[#FFFBEB] border-[#FDE68A]';
    if (severity === 'Low') return 'text-[#166534] bg-[#F0FDF4] border-[#BBF7D0]';
    return 'text-[#334155] bg-[#F8FAFC] border-[#CBD5E1]';
  }

  return (
    <div className="space-y-6">
      {/* Important Clinical / Screening Transparency Notice */}
      <div className="p-4 rounded-xl bg-[#F7FAF8] border border-[#D4E2D8] flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5" />
        <div className="text-xs text-[#344E3D] leading-relaxed">
          <span className="font-semibold text-[#112619]">
            {language === 'te' ? 'ముఖ్యమైన ఏఐ పరీక్ష గమనిక: ' : 'AI Visual Screening Notice: '}
          </span>
          {language === 'te'
            ? 'ఇది ఫోటో ఆధారిత ఏఐ ప్రాథమిక అంచనా మాత్రమే, ప్రయోగశాల నిర్ధారణ కాదు. ప్రమాదకరమైన రసాయన పురుగుమందుల మిశ్రమాలను ఈ యాప్ సూచించదు. తీవ్రమైన పంట నష్టానికి స్థానిక వ్యవసాయ అధికారిని (KVK / రైతు భరోసా కేంద్రం) సంప్రదించండి.'
            : 'Results represent AI-assisted visual symptom screening, not a confirmed laboratory diagnosis. PlantCare AI never prescribes hazardous chemical mixes or unsupported pesticide dosages. For severe field outbreaks, consult a certified local agronomist or horticulture extension officer.'}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Upload Form */}
        <section className="lg:col-span-5 bg-white border border-[#DCE5DE] rounded-2xl p-6 space-y-5">
          <div>
            <h1 className="text-xl font-semibold text-[#112619]">
              {language === 'te' ? 'మొక్క వ్యాధి నిర్ధారణ' : 'Plant Disease Screening'}
            </h1>
            <p className="text-xs text-[#5A6E61] mt-1">
              {language === 'te'
                ? 'పసుపు ఆకులు, గోధుమ/నల్ల మచ్చలు, తెల్ల పొడి, ముడత లేదా రంధ్రాల స్పష్టమైన క్లోజప్ ఫోటో అప్‌లోడ్ చేయండి.'
                : 'Upload a sharp close-up of affected leaves (yellowing, brown/black spots, white powder, curling, drying, or pest holes).'}
            </p>
          </div>

          <label className="block border border-dashed border-[#B8CABD] rounded-xl bg-[#F7FAF8] hover:bg-[#EFF5F0] transition-colors cursor-pointer overflow-hidden">
            {previewUrl ? (
              <div className="aspect-[4/3] relative">
                <BotanicalImage src={previewUrl} alt="Leaf specimen preview" />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-4 py-3 flex items-center justify-between text-xs text-white">
                  <span className="truncate">{file ? file.name : 'Saved leaf photo'}</span>
                  <span className="font-medium shrink-0 ml-2">Change photo</span>
                </div>
              </div>
            ) : (
              <div className="py-12 px-6 text-center space-y-2.5">
                <div className="w-12 h-12 rounded-xl bg-[#FEF3C7] text-[#B45309] flex items-center justify-center mx-auto">
                  <Upload className="w-5 h-5" />
                </div>
                <p className="text-sm font-medium text-[#132A1C]">
                  {language === 'te' ? 'ఆకు ఫోటో అప్‌లోడ్ చేయండి' : 'Click to upload leaf photograph'}
                </p>
                <p className="text-xs text-[#647A6C]">JPG, PNG, or WebP · Max 6 MB</p>
              </div>
            )}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                const chosen = e.target.files?.[0];
                if (chosen) selectFile(chosen);
                e.target.value = '';
              }}
              className="sr-only"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#4A5E51] mb-1">
                {language === 'te' ? 'సేవ్ చేసిన మొక్కకు లింక్' : 'Link Saved Plant'}
              </label>
              <select
                value={selectedPlantId}
                onChange={(e) => setSelectedPlantId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F7FAF8] border border-[#DCE5DE] text-xs text-[#132A1C] focus:outline-none focus:border-[#155E3A]"
              >
                <option value="">None / Unlisted</option>
                {plants.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A5E51] mb-1">
                {language === 'te' ? 'మొక్క పేరు (తెలిస్తే)' : 'Plant Name (Optional)'}
              </label>
              <input
                type="text"
                value={plantNameHint}
                onChange={(e) => setPlantNameHint(e.target.value)}
                placeholder="e.g., Tomato, Rose, Tulsi"
                className="w-full px-3 py-2 rounded-xl bg-[#F7FAF8] border border-[#DCE5DE] text-xs text-[#132A1C] focus:outline-none focus:border-[#155E3A]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4A5E51] mb-1">
              {language === 'te' ? 'మీరు గమనించిన లక్షణాలు' : 'Observed Symptoms & Recent Care'}
            </label>
            <textarea
              rows={2}
              value={symptomNotes}
              onChange={(e) => setSymptomNotes(e.target.value)}
              placeholder={
                language === 'te'
                  ? 'ఉదా: గత 3 రోజులుగా క్రింది ఆకులపై నల్ల మచ్చలు కనిపిస్తున్నాయి...'
                  : 'e.g., Lower leaves started yellowing with dark spots after rainy days...'
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7FAF8] border border-[#DCE5DE] text-sm text-[#132A1C] focus:outline-none focus:border-[#155E3A]"
            />
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B] flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="button"
            disabled={!file || screening}
            onClick={handleRunScreening}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#155E3A] text-white text-sm font-medium hover:bg-[#104A2D] disabled:opacity-45 transition-colors cursor-pointer"
          >
            {screening ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{language === 'te' ? 'ఆకు లక్షణాలను పరీక్షిస్తోంది...' : 'Screening Leaf Symptoms...'}</span>
              </>
            ) : (
              <>
                <ShieldAlert className="w-4 h-4" />
                <span>{language === 'te' ? 'వ్యాధి పరీక్ష ప్రారంభించు' : 'Run Disease Screening'}</span>
              </>
            )}
          </button>
        </section>

        {/* Screening Analysis Report */}
        <section className="lg:col-span-7 bg-white border border-[#DCE5DE] rounded-2xl p-6 min-h-[480px]">
          {screening ? (
            <div className="py-20 text-center space-y-3">
              <Loader2 className="w-8 h-8 text-[#155E3A] animate-spin mx-auto" />
              <p className="text-sm font-medium text-[#132A1C]">
                {language === 'te'
                  ? 'ఆకుల రంగు, మచ్చలు మరియు సంభావ్య కారణాలను విశ్లేషిస్తోంది...'
                  : 'Inspecting discoloration, lesions, curl patterns, and safe care steps...'}
              </p>
            </div>
          ) : !result ? (
            <div className="py-20 text-center max-w-md mx-auto space-y-2">
              <ShieldAlert className="w-8 h-8 text-[#96B09F] mx-auto" />
              <h2 className="text-base font-semibold text-[#132A1C]">
                {language === 'te' ? 'వ్యాధి పరీక్ష నివేదిక' : 'Structured Screening Report'}
              </h2>
              <p className="text-xs text-[#5A6E61] leading-relaxed">
                {language === 'te'
                  ? 'ఆకు ఫోటో అప్‌లోడ్ చేసిన తర్వాత సాధ్యమైన సమస్య, కనిపించే లక్షణాలు, కారణాలు, సురక్షిత నివారణ చర్యలు ఇక్కడ చూపబడతాయి.'
                  : 'Upload a leaf photograph to inspect visible symptoms, possible causes, preventive steps, and safe non-hazardous care recommendations.'}
              </p>
            </div>
          ) : result.isUnclear ? (
            <div className="space-y-4 py-6">
              <div className="p-4 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] space-y-1.5">
                <p className="text-sm font-semibold">Uncertain Visual Result — Clearer Photograph Requested</p>
                <p className="text-xs leading-relaxed">
                  {result.clarificationRequest ||
                    'The uploaded photograph does not clearly show leaf surface detail. Please take a close-up photo in natural daylight showing both the top and underside of an affected leaf.'}
                </p>
              </div>
              {result.followUpQuestions.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-[#132A1C]">Helpful Details to Check</h3>
                  <ul className="mt-1.5 list-disc list-inside space-y-1 text-sm text-[#354E3E]">
                    {result.followUpQuestions.map((q, i) => (
                      <li key={i}>{q}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#E8EFEA]">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#5A6E61]">
                    <span>Plant: {result.plantIdentified}</span>
                    <span aria-hidden="true">·</span>
                    <span>Confidence: {result.confidenceLevel}</span>
                  </div>
                  <h2 className="text-2xl font-semibold text-[#112619]">{result.possibleCondition}</h2>
                  <p className={`inline-block mt-1 px-2.5 py-0.5 rounded-md border text-xs font-medium ${severityStyle(result.severity)}`}>
                    Estimated Severity: {result.severity}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSpeak}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D4E0D7] bg-[#F7FAF8] text-xs font-medium text-[#132A1C] hover:bg-[#EAF2EC] cursor-pointer"
                  >
                    {speaking ? <Square className="w-3.5 h-3.5 fill-current" /> : <Volume2 className="w-3.5 h-3.5" />}
                    <span>{speaking ? 'Stop' : language === 'te' ? 'వినండి' : 'Speak'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onConsultDoctor(
                        language === 'te'
                          ? `నా ${result.plantIdentified} మొక్కలో "${result.possibleCondition}" లక్షణాలు కనిపించాయి. దీనికి సురక్షితమైన తదుపరి సంరక్షణ ఏమిటి?`
                          : `My ${result.plantIdentified} showed signs of "${result.possibleCondition}". What follow-up care should I take next?`
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#155E3A] text-white text-xs font-medium hover:bg-[#104A2D] cursor-pointer"
                  >
                    <Stethoscope className="w-3.5 h-3.5" />
                    <span>{language === 'te' ? 'ప్లాంట్ డాక్టర్‌ను అడగండి' : 'Ask Plant Doctor'}</span>
                  </button>
                </div>
              </div>

              <p className="text-sm text-[#243E2E] leading-relaxed">{result.explanation}</p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-[#FAFCFA] border border-[#E6EEE8]">
                  <h3 className="text-xs font-semibold text-[#155E3A]">Visible Symptoms Observed</h3>
                  <ul className="mt-2 list-disc list-inside space-y-1 text-xs text-[#2E4838] leading-relaxed">
                    {result.visibleSymptoms.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-[#FAFCFA] border border-[#E6EEE8]">
                  <h3 className="text-xs font-semibold text-[#155E3A]">Possible Causes</h3>
                  <ul className="mt-2 list-disc list-inside space-y-1 text-xs text-[#2E4838] leading-relaxed">
                    {result.possibleCauses.map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-[#FAFCFA] border border-[#E6EEE8]">
                  <h3 className="text-xs font-semibold text-[#155E3A]">Suggested Next Steps</h3>
                  <ul className="mt-2 list-disc list-inside space-y-1 text-xs text-[#2E4838] leading-relaxed">
                    {result.suggestedNextSteps.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-[#FAFCFA] border border-[#E6EEE8]">
                  <h3 className="text-xs font-semibold text-[#155E3A]">Preventive Measures</h3>
                  <ul className="mt-2 list-disc list-inside space-y-1 text-xs text-[#2E4838] leading-relaxed">
                    {result.preventiveMeasures.map((m, i) => (
                      <li key={i}>{m}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#F3F8F4] border border-[#D4E4D8] space-y-2">
                <h3 className="text-xs font-semibold text-[#112619]">Safe Plant-Care Recommendations</h3>
                <ul className="list-disc list-inside space-y-1 text-xs text-[#233D2D] leading-relaxed">
                  {result.safeCareRecommendations.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>

              {result.followUpQuestions.length > 0 && (
                <div className="space-y-1.5">
                  <h3 className="text-xs font-semibold text-[#132A1C]">Questions to Narrow Down Further</h3>
                  <ul className="list-disc list-inside space-y-1 text-xs text-[#4A5E51]">
                    {result.followUpQuestions.map((q, i) => (
                      <li key={i}>{q}</li>
                    ))}
                  </ul>
                </div>
              )}

              <p className="text-[11px] text-[#5F7366] pt-3 border-t border-[#E8EFEA]">
                {result.disclaimer}
              </p>
            </div>
          )}
        </section>
      </div>

      {/* Previous Disease Screenings */}
      {diseaseHistory.length > 0 && (
        <section className="bg-white border border-[#DCE5DE] rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#112619]">
            {language === 'te' ? 'గత వ్యాధి పరీక్షల చరిత్ర' : 'Previous Screening Records'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {diseaseHistory.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-3.5 p-3 rounded-xl border border-[#E5EDE7] hover:border-[#155E3A]/40 transition-colors"
              >
                <div
                  onClick={() => {
                    if (item.result) {
                      setResult(item.result as DiseaseScreeningResult);
                      setPreviewUrl(item.image_url);
                      setFile(null);
                    }
                  }}
                  className="w-14 h-14 rounded-lg overflow-hidden shrink-0 cursor-pointer"
                >
                  <BotanicalImage src={item.image_url} alt={item.summary} />
                </div>
                <div
                  onClick={() => {
                    if (item.result) {
                      setResult(item.result as DiseaseScreeningResult);
                      setPreviewUrl(item.image_url);
                      setFile(null);
                    }
                  }}
                  className="min-w-0 flex-1 cursor-pointer"
                >
                  <p className="text-sm font-medium text-[#132A1C] truncate">{item.summary}</p>
                  <p className="text-xs text-[#5A6E61] mt-0.5">
                    {item.confidence_level} · {new Date(item.created_at).toLocaleDateString()}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Delete screening record"
                  onClick={async () => {
                    await api.deleteAnalysis(item.id);
                    onDataChanged();
                  }}
                  className="p-2 text-[#7C9083] hover:text-[#B91C1C] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
