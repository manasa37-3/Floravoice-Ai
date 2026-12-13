import {
  AlertCircle,
  BookmarkPlus,
  Camera,
  Check,
  Loader2,
  Square,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { speakText, stopAllSpeech } from '../lib/speech';
import type {
  Language,
  PlantAnalysisRecord,
  PlantIdentificationResult,
} from '../types';
import { BotanicalImage } from './BotanicalImage';

interface PlantIdentificationViewProps {
  language: Language;
  ttsEngine: 'gemini' | 'browser';
  initialFile?: File | null;
  onConsumeInitialFile?: () => void;
  history: PlantAnalysisRecord[];
  onDataChanged: () => void;
}

export function PlantIdentificationView({
  language,
  ttsEngine,
  initialFile,
  onConsumeInitialFile,
  history,
  onDataChanged,
}: PlantIdentificationViewProps) {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PlantIdentificationResult | null>(null);
  const [savedImageUrl, setSavedImageUrl] = useState<string | null>(null);
  const [savedToCollection, setSavedToCollection] = useState(false);
  const [savingPlant, setSavingPlant] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  const idHistory = history.filter((a) => a.analysis_type === 'identification');

  useEffect(() => {
    if (initialFile) {
      selectFile(initialFile);
      onConsumeInitialFile?.();
    }
    return () => stopAllSpeech();
  }, [initialFile]);

  function selectFile(chosen: File) {
    setError(null);
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(chosen.type)) {
      setError('Unsupported file type. Please choose a JPG, PNG, or WebP photograph.');
      return;
    }
    if (chosen.size > 6 * 1024 * 1024) {
      setError('Image is larger than 6 MB. Please choose a smaller photograph.');
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(chosen);
    setPreviewUrl(URL.createObjectURL(chosen));
    setResult(null);
    setSavedImageUrl(null);
    setSavedToCollection(false);
  }

  async function handleAnalyze() {
    if (!file) {
      setError('Please upload a plant photograph first.');
      return;
    }
    setError(null);
    setAnalyzing(true);
    setSavedToCollection(false);
    try {
      const res = await api.identifyPlant(file, language, notes);
      setResult(res.result);
      setSavedImageUrl(res.imageUrl);
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Plant identification failed.');
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleSaveToMyPlants() {
    if (!result || result.isUnclear) return;
    setSavingPlant(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append('name', result.commonName);
      fd.append('scientific_name', result.scientificName || '');
      fd.append('category', result.category || 'Indoor');
      if (savedImageUrl) fd.append('image_url', savedImageUrl);
      fd.append('sunlight', result.sunlight || 'Bright indirect light');
      fd.append('soil_type', result.soilRequirements || 'Well-draining mix');
      fd.append('watering_frequency_days', '4');
      fd.append('notes', `${result.growingRequirements}\nWatering: ${result.wateringGuidance}`);
      await api.createPlant(fd);
      setSavedToCollection(true);
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save plant to My Plants.');
    } finally {
      setSavingPlant(false);
    }
  }

  async function handleSpeakSummary() {
    if (!result) return;
    if (speaking) {
      stopAllSpeech();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    try {
      await speakText({
        text: result.careSummarySpeech || `${result.commonName}. ${result.growingRequirements}`,
        language,
        engine: ttsEngine,
        onStart: () => setSpeaking(true),
        onEnd: () => setSpeaking(false),
      });
    } catch {
      setSpeaking(false);
    }
  }

  function loadHistoryItem(item: PlantAnalysisRecord) {
    if (!item.result) return;
    setResult(item.result as PlantIdentificationResult);
    setSavedImageUrl(item.image_url);
    setPreviewUrl(item.image_url);
    setFile(null);
    setSavedToCollection(false);
    setError(null);
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Upload & Controls */}
        <section className="lg:col-span-5 bg-white border border-[#DCE5DE] rounded-2xl p-6 space-y-5">
          <div>
            <h1 className="text-xl font-semibold text-[#112619]">
              {language === 'te' ? 'ఏఐ మొక్క గుర్తింపు' : 'AI Plant Identification'}
            </h1>
            <p className="text-xs text-[#5A6E61] mt-1">
              {language === 'te'
                ? 'స్పష్టమైన వెలుతురులో మొక్క లేదా ఆకు ఫోటో అప్‌లోడ్ చేయండి.'
                : 'Upload a well-lit photograph showing leaves, stems, or flowers for species identification.'}
            </p>
          </div>

          <label className="block border border-dashed border-[#B8CABD] rounded-xl bg-[#F7FAF8] hover:bg-[#EFF5F0] transition-colors cursor-pointer overflow-hidden">
            {previewUrl ? (
              <div className="aspect-[4/3] relative">
                <BotanicalImage src={previewUrl} alt="Uploaded plant preview" />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-4 py-3 flex items-center justify-between text-xs text-white">
                  <span className="truncate">{file ? file.name : 'Saved specimen photo'}</span>
                  <span className="font-medium shrink-0 ml-2">Change photo</span>
                </div>
              </div>
            ) : (
              <div className="py-12 px-6 text-center space-y-2.5">
                <div className="w-12 h-12 rounded-xl bg-[#E7F1EA] text-[#155E3A] flex items-center justify-center mx-auto">
                  <Upload className="w-5 h-5" />
                </div>
                <p className="text-sm font-medium text-[#132A1C]">
                  {language === 'te' ? 'ఫోటో ఎంచుకోవడానికి క్లిక్ చేయండి' : 'Click to upload plant photograph'}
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

          <div>
            <label className="block text-xs font-medium text-[#4A5E51] mb-1.5">
              {language === 'te' ? 'అదనపు వివరాలు (ఐచ్ఛికం)' : 'Optional Context (Location, Pot/Garden)'}
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={
                language === 'te'
                  ? 'ఉదా: బాల్కనీలో కుండీలో పెరుగుతోంది...'
                  : 'e.g., Growing indoors near an east-facing window...'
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
            disabled={!file || analyzing}
            onClick={handleAnalyze}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#155E3A] text-white text-sm font-medium hover:bg-[#104A2D] disabled:opacity-45 transition-colors cursor-pointer"
          >
            {analyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{language === 'te' ? 'మొక్కను విశ్లేషిస్తోంది...' : 'Analyzing Specimen...'}</span>
              </>
            ) : (
              <>
                <Camera className="w-4 h-4" />
                <span>{language === 'te' ? 'మొక్కను గుర్తించండి' : 'Identify Plant'}</span>
              </>
            )}
          </button>
        </section>

        {/* Results Panel */}
        <section className="lg:col-span-7 bg-white border border-[#DCE5DE] rounded-2xl p-6 min-h-[440px]">
          {analyzing ? (
            <div className="py-20 text-center space-y-3">
              <Loader2 className="w-8 h-8 text-[#155E3A] animate-spin mx-auto" />
              <p className="text-sm font-medium text-[#132A1C]">
                {language === 'te'
                  ? 'ఆకుల ఆకృతి, ఈనెలు మరియు లక్షణాలను పరిశీలిస్తోంది...'
                  : 'Inspecting leaf morphology, venation, and growth habits...'}
              </p>
              <p className="text-xs text-[#5A6E61]">Powered by Gemini Vision multimodal analysis</p>
            </div>
          ) : !result ? (
            <div className="py-20 text-center max-w-md mx-auto space-y-2">
              <Camera className="w-8 h-8 text-[#96B09F] mx-auto" />
              <h2 className="text-base font-semibold text-[#132A1C]">
                {language === 'te' ? 'గుర్తింపు ఫలితాలు ఇక్కడ కనిపిస్తాయి' : 'Identification Report Ready'}
              </h2>
              <p className="text-xs text-[#5A6E61] leading-relaxed">
                {language === 'te'
                  ? 'మొక్క పేరు, శాస్త్రీయ నామం, సూర్యరశ్మి, నీరు, మట్టి మరియు పెంపక వివరాలను పొందడానికి ఎడమవైపు ఫోటో అప్‌లోడ్ చేయండి.'
                  : 'Upload a plant photograph to receive common & Telugu names, scientific name, visible characteristics, confidence explanation, and practical growing requirements.'}
              </p>
            </div>
          ) : result.isUnclear ? (
            <div className="py-10 px-4 space-y-4">
              <div className="p-4 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] space-y-1.5">
                <p className="text-sm font-semibold">
                  {language === 'te'
                    ? 'ఫోటో స్పష్టంగా లేదు — మరొక ఫోటో అవసరం'
                    : 'Image Too Unclear for Reliable Identification'}
                </p>
                <p className="text-xs leading-relaxed">
                  {result.clarificationRequest ||
                    'Please capture a sharper, well-lit close-up of the leaves and stem against a simple background so we do not guess the species.'}
                </p>
              </div>
              <p className="text-xs text-[#5A6E61]">{result.confidenceExplanation}</p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#E8EFEA]">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#5A6E61]">
                    <span>{result.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>Confidence: {result.confidenceLevel}</span>
                  </div>
                  <h2 className="mt-1 text-2xl font-semibold text-[#112619]">{result.commonName}</h2>
                  <p className="text-sm text-[#355A43] mt-0.5">
                    {result.teluguName && <span>{result.teluguName}</span>}
                    {result.teluguName && result.scientificName && <span className="mx-2 text-[#9EB0A3]">·</span>}
                    {result.scientificName && <span className="italic">{result.scientificName}</span>}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSpeakSummary}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D4E0D7] bg-[#F7FAF8] text-xs font-medium text-[#132A1C] hover:bg-[#EAF2EC] cursor-pointer whitespace-nowrap"
                  >
                    {speaking ? <Square className="w-3.5 h-3.5 fill-current" /> : <Volume2 className="w-3.5 h-3.5" />}
                    <span>{speaking ? 'Stop' : language === 'te' ? 'వినండి' : 'Speak'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={savedToCollection || savingPlant}
                    onClick={handleSaveToMyPlants}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      savedToCollection
                        ? 'bg-[#DCFCE7] text-[#166534]'
                        : 'bg-[#155E3A] text-white hover:bg-[#104A2D]'
                    }`}
                  >
                    {savedToCollection ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>{language === 'te' ? 'నా మొక్కలలో సేవ్ అయింది' : 'Saved to My Plants'}</span>
                      </>
                    ) : (
                      <>
                        <BookmarkPlus className="w-3.5 h-3.5" />
                        <span>{savingPlant ? 'Saving...' : language === 'te' ? 'నా మొక్కలకు జోడించు' : 'Save to My Plants'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Confidence Rationale */}
              <div className="text-xs text-[#465E4F] bg-[#F7FAF8] border border-[#E5EDE7] rounded-xl p-3.5">
                <span className="font-semibold text-[#132A1C]">Confidence Assessment ({result.confidenceLevel}): </span>
                {result.confidenceExplanation}
              </div>

              {/* Care Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-[#FAFCFA] border border-[#E6EEE8]">
                  <p className="text-xs font-semibold text-[#155E3A]">Sunlight Requirements</p>
                  <p className="mt-1 text-sm text-[#243E2E] leading-relaxed">{result.sunlight}</p>
                </div>
                <div className="p-4 rounded-xl bg-[#FAFCFA] border border-[#E6EEE8]">
                  <p className="text-xs font-semibold text-[#155E3A]">Watering Guidance</p>
                  <p className="mt-1 text-sm text-[#243E2E] leading-relaxed">{result.wateringGuidance}</p>
                </div>
                <div className="p-4 rounded-xl bg-[#FAFCFA] border border-[#E6EEE8]">
                  <p className="text-xs font-semibold text-[#155E3A]">Soil Requirements</p>
                  <p className="mt-1 text-sm text-[#243E2E] leading-relaxed">{result.soilRequirements}</p>
                </div>
                <div className="p-4 rounded-xl bg-[#FAFCFA] border border-[#E6EEE8]">
                  <p className="text-xs font-semibold text-[#155E3A]">Suitable Growing Environment</p>
                  <p className="mt-1 text-sm text-[#243E2E] leading-relaxed">{result.suitableEnvironment}</p>
                </div>
              </div>

              {/* Visible Characteristics & Growing Overview */}
              <div className="space-y-3">
                <div>
                  <h3 className="text-xs font-semibold text-[#132A1C]">Visible Characteristics Observed</h3>
                  <ul className="mt-1.5 list-disc list-inside space-y-1 text-sm text-[#354E3E]">
                    {result.visibleCharacteristics.map((c, idx) => (
                      <li key={idx}>{c}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-[#132A1C]">Basic Growing Requirements</h3>
                  <p className="mt-1 text-sm text-[#354E3E] leading-relaxed">{result.growingRequirements}</p>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Previous Identifications */}
      {idHistory.length > 0 && (
        <section className="bg-white border border-[#DCE5DE] rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#112619]">
            {language === 'te' ? 'గత మొక్క గుర్తింపుల చరిత్ర' : 'Previous Identification History'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {idHistory.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-3.5 p-3 rounded-xl border border-[#E5EDE7] hover:border-[#155E3A]/40 transition-colors"
              >
                <div
                  onClick={() => loadHistoryItem(item)}
                  className="w-14 h-14 rounded-lg overflow-hidden shrink-0 cursor-pointer"
                >
                  <BotanicalImage src={item.image_url} alt={item.summary} />
                </div>
                <div onClick={() => loadHistoryItem(item)} className="min-w-0 flex-1 cursor-pointer">
                  <p className="text-sm font-medium text-[#132A1C] truncate">{item.summary}</p>
                  <p className="text-xs text-[#5A6E61] mt-0.5">
                    {item.confidence_level} · {new Date(item.created_at).toLocaleDateString()}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Delete analysis"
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
