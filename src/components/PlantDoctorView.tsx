import {
  AlertCircle,
  ImagePlus,
  Loader2,
  Send,
  Square,
  Stethoscope,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import { speakText, stopAllSpeech } from '../lib/speech';
import type { ConversationMessage, Language, PlantRecord } from '../types';
import { BotanicalImage } from './BotanicalImage';

interface PlantDoctorViewProps {
  language: Language;
  ttsEngine: 'gemini' | 'browser';
  plants: PlantRecord[];
  prefillQuestion?: string | null;
  onConsumePrefill?: () => void;
}

const DOCTOR_PROMPTS: Record<Language, string[]> = {
  en: [
    'Why is my plant not growing new leaves?',
    'Why are lower leaves turning yellow while soil feels damp?',
    'Why is my balcony plant drying out even after watering?',
    'How can I protect my vegetables from mealybugs and aphids organically?',
    'Which organic fertilizer works best during flowering?',
  ],
  te: [
    'నా మొక్క ఎందుకు సరిగ్గా పెరగడం లేదు?',
    'మొక్క ఆకులు పసుపు రంగులోకి మారుతున్నాయి — కారణం ఏమిటి?',
    'నీరు పోసినా మొక్క ఎందుకు ఎండిపోతోంది?',
    'రసాయనాలు లేకుండా పురుగుల నుండి మొక్కలను ఎలా రక్షించాలి?',
    'పూత దశలో ఏ సేంద్రీయ ఎరువు మంచిది?',
  ],
};

export function PlantDoctorView({
  language,
  ttsEngine,
  plants,
  prefillQuestion,
  onConsumePrefill,
}: PlantDoctorViewProps) {
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [input, setInput] = useState('');
  const [selectedPlantId, setSelectedPlantId] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<number | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    api
      .getConversations('doctor')
      .then((res) => {
        if (active) setMessages(res.messages);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load doctor history.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      stopAllSpeech();
    };
  }, []);

  useEffect(() => {
    if (prefillQuestion) {
      setInput(prefillQuestion);
      onConsumePrefill?.();
    }
  }, [prefillQuestion]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  async function handleSend(textOverride?: string) {
    const raw = (textOverride ?? input).trim();
    if (!raw && !photoFile) {
      setError('Please enter your plant health question or attach a leaf photo.');
      return;
    }

    const linkedPlant = plants.find((p) => String(p.id) === selectedPlantId);
    const composedMessage = linkedPlant
      ? `[Regarding my saved plant: ${linkedPlant.name} (${linkedPlant.category}), health: ${linkedPlant.health_status}, soil: ${linkedPlant.soil_type}] ${raw}`
      : raw;

    setError(null);
    setSending(true);
    try {
      const res = await api.sendAssistantMessage({
        channel: 'doctor',
        message: composedMessage,
        language,
        imageFile: photoFile,
      });
      setMessages((prev) => [...prev, res.userMessage, res.assistantMessage]);
      setInput('');
      setPhotoFile(null);
      if (photoPreview) {
        URL.revokeObjectURL(photoPreview);
        setPhotoPreview(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Plant Doctor could not respond.');
    } finally {
      setSending(false);
    }
  }

  async function toggleSpeak(msg: ConversationMessage) {
    if (speakingId === msg.id) {
      stopAllSpeech();
      setSpeakingId(null);
      return;
    }
    setSpeakingId(msg.id);
    try {
      await speakText({
        text: msg.content,
        language,
        engine: ttsEngine,
        onStart: () => setSpeakingId(msg.id),
        onEnd: () => setSpeakingId(null),
      });
    } catch {
      setSpeakingId(null);
    }
  }

  async function handleClear() {
    stopAllSpeech();
    await api.clearConversations('doctor');
    setMessages([]);
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left Diagnostic Context Sidebar */}
      <aside className="xl:col-span-4 bg-white border border-[#DCE5DE] rounded-2xl p-6 space-y-5">
        <div>
          <h1 className="text-xl font-semibold text-[#112619]">
            {language === 'te' ? 'ఏఐ ప్లాంట్ డాక్టర్' : 'AI Plant Doctor'}
          </h1>
          <p className="text-xs text-[#5A6E61] mt-1 leading-relaxed">
            {language === 'te'
              ? 'మీ సేవ్ చేసిన మొక్కలు, నీటి చరిత్ర, నేల మరియు వాతావరణం ఆధారంగా వ్యక్తిగత సంరక్షణ సలహాలు పొందండి.'
              : 'Conversational horticultural troubleshooting informed by your saved plants, soil type, watering history, and recent screenings.'}
          </p>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#4A5E51] mb-1.5">
            {language === 'te' ? 'ఏ మొక్క గురించి అడుగుతున్నారు?' : 'Focus on a Saved Plant (Optional)'}
          </label>
          <select
            value={selectedPlantId}
            onChange={(e) => setSelectedPlantId(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7FAF8] border border-[#DCE5DE] text-sm text-[#132A1C] focus:outline-none focus:border-[#155E3A]"
          >
            <option value="">{language === 'te' ? 'అన్ని మొక్కలు / సాధారణ ప్రశ్న' : 'All plants / General consultation'}</option>
            {plants.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.health_status})
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium text-[#4A5E51]">
            {language === 'te' ? 'సాధారణ సమస్యలు' : 'Common Diagnostic Questions'}
          </p>
          <div className="space-y-1.5">
            {DOCTOR_PROMPTS[language].map((q) => (
              <button
                key={q}
                type="button"
                disabled={sending}
                onClick={() => handleSend(q)}
                className="w-full text-left px-3 py-2 rounded-lg text-xs text-[#233D2D] bg-[#F6F9F7] hover:bg-[#EAF2EC] border border-transparent hover:border-[#CDE0D2] transition-colors cursor-pointer disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* Right Consultation Chat */}
      <section className="xl:col-span-8 bg-white border border-[#DCE5DE] rounded-2xl flex flex-col min-h-[600px] max-h-[760px]">
        <div className="px-6 py-4 border-b border-[#E8EFEA] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Stethoscope className="w-5 h-5 text-[#155E3A]" />
            <div>
              <h2 className="text-base font-semibold text-[#112619]">
                {language === 'te' ? 'డాక్టర్ సంప్రదింపు చరిత్ర' : 'Consultation Thread'}
              </h2>
              <p className="text-xs text-[#5A6E61]">
                {language === 'te' ? 'తెలుగు & ఇంగ్లీష్‌లో సమాధానాలు' : 'Remembers prior context across follow-up questions'}
              </p>
            </div>
          </div>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[#5A6E61] hover:text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{language === 'te' ? 'క్లియర్ చేయి' : 'Clear'}</span>
            </button>
          )}
        </div>

        {error && (
          <div className="mx-6 mt-4 p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span className="flex-1">{error}</span>
            <button type="button" onClick={() => setError(null)} className="cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {loading ? (
            <div className="py-12 text-center text-sm text-[#5A6E61]">Loading consultation thread...</div>
          ) : messages.length === 0 ? (
            <div className="py-16 text-center max-w-md mx-auto space-y-2">
              <Stethoscope className="w-8 h-8 text-[#96B09F] mx-auto" />
              <p className="text-sm font-medium text-[#132A1C]">
                {language === 'te'
                  ? 'మీ మొక్క సమస్యను వివరించండి'
                  : 'Describe what you observe on your plant'}
              </p>
              <p className="text-xs text-[#5A6E61] leading-relaxed">
                {language === 'te'
                  ? 'ఆకుల రంగు, నీటి సమయం, ఎండ మరియు ఫోటోను పంచుకుంటే మరింత ఖచ్చితమైన సలహా ఇస్తాను.'
                  : 'Mention symptoms, watering schedule, sunlight, or attach a close-up photo for personalized step-by-step guidance.'}
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div key={msg.id} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      isUser
                        ? 'bg-[#155E3A] text-white'
                        : 'bg-[#F5F8F6] text-[#132A1C] border border-[#E2EAE4]'
                    }`}
                  >
                    {msg.image_url && (
                      <div className="mb-2.5 w-44 h-32 rounded-lg overflow-hidden border border-white/20">
                        <BotanicalImage src={msg.image_url} alt="Attached leaf photo" />
                      </div>
                    )}
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  </div>

                  <div className="mt-1 px-1 flex items-center gap-3 text-[11px] text-[#6B7F72]">
                    <span className="font-mono-nums">
                      {new Date(msg.created_at).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    {!isUser && (
                      <button
                        type="button"
                        onClick={() => toggleSpeak(msg)}
                        className="inline-flex items-center gap-1 font-medium text-[#155E3A] hover:underline cursor-pointer"
                      >
                        {speakingId === msg.id ? (
                          <>
                            <Square className="w-3 h-3 fill-current" />
                            <span>Stop</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3 h-3" />
                            <span>{language === 'te' ? 'వినండి' : 'Listen'}</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
          {sending && (
            <div className="flex items-center gap-2 text-xs text-[#5A6E61]">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#155E3A]" />
              <span>{language === 'te' ? 'ప్లాంట్ డాక్టర్ ఆలోచిస్తోంది...' : 'Plant Doctor is preparing guidance...'}</span>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Input Form */}
        <div className="p-4 border-t border-[#E8EFEA] space-y-2.5">
          {photoPreview && (
            <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-[#F6F9F7] border border-[#DCE5DE]">
              <img src={photoPreview} alt="Preview" className="w-10 h-10 rounded object-cover" />
              <span className="text-xs text-[#233D2D] truncate flex-1">{photoFile?.name}</span>
              <button
                type="button"
                onClick={() => {
                  URL.revokeObjectURL(photoPreview);
                  setPhotoPreview(null);
                  setPhotoFile(null);
                }}
                className="p-1 text-[#5A6E61] hover:text-[#B91C1C] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2"
          >
            <label
              title="Attach plant photo"
              className="p-2.5 rounded-xl bg-[#F6F9F7] border border-[#DCE5DE] text-[#155E3A] hover:bg-[#EAF2EC] cursor-pointer shrink-0"
            >
              <ImagePlus className="w-4 h-4" />
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  const chosen = e.target.files?.[0];
                  if (!chosen) return;
                  if (chosen.size > 6 * 1024 * 1024) {
                    setError('Photo must be 6 MB or smaller.');
                    return;
                  }
                  if (photoPreview) URL.revokeObjectURL(photoPreview);
                  setPhotoFile(chosen);
                  setPhotoPreview(URL.createObjectURL(chosen));
                  e.target.value = '';
                }}
                className="sr-only"
              />
            </label>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                language === 'te'
                  ? 'మీ మొక్క సమస్యను ఇక్కడ అడగండి...'
                  : 'Ask Plant Doctor about yellow leaves, pests, soil, or growth...'
              }
              disabled={sending}
              className="flex-1 px-4 py-2.5 rounded-xl bg-[#F6F9F7] border border-[#DCE5DE] text-sm text-[#132A1C] focus:outline-none focus:border-[#155E3A]"
            />

            <button
              type="submit"
              disabled={sending || (!input.trim() && !photoFile)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#155E3A] text-white text-sm font-medium hover:bg-[#104A2D] disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>{language === 'te' ? 'పంపండి' : 'Ask'}</span>
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
