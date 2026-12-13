import {
  AlertCircle,
  BellPlus,
  Check,
  ImagePlus,
  Loader2,
  Mic,
  MicOff,
  Send,
  Square,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import {
  getSpeechRecognitionConstructor,
  speakText,
  stopAllSpeech,
  type BrowserSpeechRecognition,
} from '../lib/speech';
import type { ConversationMessage, Language, SuggestedReminder } from '../types';
import { BotanicalImage } from './BotanicalImage';

interface VoiceAssistantViewProps {
  language: Language;
  ttsEngine: 'gemini' | 'browser';
  autoSpeak: boolean;
  onAutoSpeakChange: (enabled: boolean) => void;
  onDataChanged: () => void;
}

type VoicePhase = 'idle' | 'listening' | 'processing' | 'speaking';

const EXAMPLE_COMMANDS: Record<Language, string[]> = {
  en: [
    'Hey PlantCare, why are my tomato plant leaves turning yellow?',
    'How much water does a Holy Basil (Tulsi) plant need?',
    'Explain common leaf diseases in Telugu.',
    'Remind me to water my tomato plant tomorrow at 8 AM.',
  ],
  te: [
    'నా టమాటా మొక్క ఆకులు పసుపు రంగులోకి ఎందుకు మారుతున్నాయి?',
    'తులసి మొక్కకు రోజుకు ఎంత నీరు పోయాలి?',
    'మొక్కల ఆకులపై తెల్లని పొడి మచ్చలు వస్తే ఏమి చేయాలి?',
    'రేపు ఉదయం నా మొక్కలకు నీరు పోయమని రిమైండర్ పెట్టండి.',
  ],
};

export function VoiceAssistantView({
  language,
  ttsEngine,
  autoSpeak,
  onAutoSpeakChange,
  onDataChanged,
}: VoiceAssistantViewProps) {
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [phase, setPhase] = useState<VoicePhase>('idle');
  const [captureMode, setCaptureMode] = useState<'live' | 'studio'>('live');
  const [recognizedText, setRecognizedText] = useState('');
  const [typedInput, setTypedInput] = useState('');
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [attachedPreview, setAttachedPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [speakingMessageId, setSpeakingMessageId] = useState<number | null>(null);
  const [savedReminderMsgIds, setSavedReminderMsgIds] = useState<Record<number, boolean>>({});
  const [followUps, setFollowUps] = useState<string[]>([]);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const transcriptBufferRef = useRef<string>('');
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const browserSttAvailable = Boolean(getSpeechRecognitionConstructor());

  useEffect(() => {
    let active = true;
    setLoadingHistory(true);
    api
      .getConversations('voice')
      .then((res) => {
        if (active) setMessages(res.messages);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load conversation history.');
      })
      .finally(() => {
        if (active) setLoadingHistory(false);
      });

    return () => {
      active = false;
      stopListeningInternal();
      stopAllSpeech();
    };
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, phase]);

  useEffect(() => {
    if (!browserSttAvailable) {
      setCaptureMode('studio');
    }
  }, [browserSttAvailable]);

  function stopListeningInternal() {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }

  async function handleSpeak(text: string, msgId?: number) {
    setError(null);
    setPhase('speaking');
    setSpeakingMessageId(msgId ?? -1);
    try {
      await speakText({
        text,
        language,
        engine: ttsEngine,
        onStart: () => setPhase('speaking'),
        onEnd: () => {
          setPhase('idle');
          setSpeakingMessageId(null);
        },
      });
    } catch (err) {
      setPhase('idle');
      setSpeakingMessageId(null);
      setError(err instanceof Error ? err.message : 'Could not play voice response.');
    }
  }

  function handleStopSpeaking() {
    stopAllSpeech();
    setPhase('idle');
    setSpeakingMessageId(null);
  }

  async function submitPrompt(promptText: string) {
    const clean = promptText.trim();
    if (!clean && !attachedFile) {
      setError(
        language === 'te'
          ? 'దయచేసి ప్రశ్న మాట్లాడండి లేదా టైప్ చేయండి.'
          : 'Please speak or type a plant question before sending.'
      );
      return;
    }

    setError(null);
    stopAllSpeech();
    setPhase('processing');
    setRecognizedText(clean);

    try {
      const res = await api.sendAssistantMessage({
        channel: 'voice',
        message: clean,
        language,
        imageFile: attachedFile,
        autoCreateReminder: false,
      });

      setMessages((prev) => [...prev, res.userMessage, res.assistantMessage]);
      setFollowUps(res.followUpSuggestions || []);
      setTypedInput('');
      setAttachedFile(null);
      if (attachedPreview) {
        URL.revokeObjectURL(attachedPreview);
        setAttachedPreview(null);
      }

      if (autoSpeak) {
        await handleSpeak(res.assistantMessage.content, res.assistantMessage.id);
      } else {
        setPhase('idle');
      }
    } catch (err) {
      setPhase('idle');
      setError(err instanceof Error ? err.message : 'Failed to process your voice question.');
    }
  }

  async function startLiveSpeechRecognition() {
    const Ctor = getSpeechRecognitionConstructor();
    if (!Ctor) {
      setCaptureMode('studio');
      await startStudioRecording();
      return;
    }

    setError(null);
    stopAllSpeech();
    transcriptBufferRef.current = '';
    setRecognizedText('');

    const rec = new Ctor();
    rec.lang = language === 'te' ? 'te-IN' : 'en-IN';
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onresult = (event) => {
      let combined = '';
      for (let i = 0; i < event.results.length; i++) {
        combined += event.results[i][0].transcript;
      }
      transcriptBufferRef.current = combined.trim();
      setRecognizedText(combined.trim());
    };

    rec.onerror = (event) => {
      recognitionRef.current = null;
      setPhase('idle');
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setError(
          language === 'te'
            ? 'మైక్రోఫోన్ అనుమతి నిరాకరించబడింది. బ్రౌజర్ సెట్టింగ్‌లో మైక్రోఫోన్ అనుమతించండి లేదా క్రింద టైప్ చేయండి.'
            : 'Microphone permission was denied. Please allow microphone access in your browser or type your question below.'
        );
      } else if (event.error === 'no-speech') {
        setError(
          language === 'te'
            ? 'మాట వినిపించలేదు. మైక్రోఫోన్‌కు దగ్గరగా స్పష్టంగా మాట్లాడండి.'
            : 'No speech detected. Please speak clearly closer to your microphone.'
        );
      } else {
        setError(
          language === 'te'
            ? 'స్పీచ్ గుర్తింపు విఫలమైంది. దయచేసి Gemini AI రికార్డింగ్ మోడ్ ప్రయత్నించండి.'
            : `Live speech recognition error (${event.error}). Try Gemini AI Audio Capture mode or type below.`
        );
      }
    };

    rec.onend = () => {
      recognitionRef.current = null;
      const finalTranscript = transcriptBufferRef.current.trim();
      if (finalTranscript) {
        submitPrompt(finalTranscript);
      } else {
        setPhase((prev) => (prev === 'listening' ? 'idle' : prev));
      }
    };

    recognitionRef.current = rec;
    setPhase('listening');
    try {
      rec.start();
    } catch {
      setPhase('idle');
      setError('Could not start browser speech recognition. Try Gemini AI Audio Capture.');
    }
  }

  async function startStudioRecording() {
    setError(null);
    stopAllSpeech();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError(
        language === 'te'
          ? 'ఈ పరికరంలో మైక్రోఫోన్ అందుబాటులో లేదు. మీరు టైప్ చేసి అడగవచ్చు.'
          : 'Microphone hardware is unavailable in this browser. You can type your question below.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      audioChunksRef.current = [];

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : '';

      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (blob.size < 1000) {
          setPhase('idle');
          setError(
            language === 'te'
              ? 'రికార్డింగ్ చాలా చిన్నదిగా ఉంది. కనీసం 1–2 సెకన్లు మాట్లాడండి.'
              : 'Recording was too short. Please speak for at least 1–2 seconds.'
          );
          return;
        }
        setPhase('processing');
        setRecognizedText(
          language === 'te' ? 'మీ వాయిస్‌ను Gemini AI తో ట్రాన్స్‌క్రైబ్ చేస్తున్నాము...' : 'Transcribing your voice with Gemini AI...'
        );
        try {
          const { transcript } = await api.transcribeAudio(blob, language);
          setRecognizedText(transcript);
          await submitPrompt(transcript);
        } catch (err) {
          setPhase('idle');
          setError(err instanceof Error ? err.message : 'Audio transcription failed.');
        }
      };

      setPhase('listening');
      setRecognizedText('');
      recorder.start();
    } catch {
      setPhase('idle');
      setError(
        language === 'te'
          ? 'మైక్రోఫోన్ యాక్సెస్ చేయలేకపోయాము. బ్రౌజర్ అనుమతులు తనిఖీ చేయండి.'
          : 'Unable to access your microphone. Please check browser microphone permissions.'
      );
    }
  }

  function handleMicToggle() {
    if (phase === 'listening') {
      if (captureMode === 'live' && recognitionRef.current) {
        recognitionRef.current.stop();
      } else if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      return;
    }

    if (phase === 'speaking') {
      handleStopSpeaking();
      return;
    }

    if (phase === 'processing') return;

    if (captureMode === 'live' && browserSttAvailable) {
      startLiveSpeechRecognition();
    } else {
      startStudioRecording();
    }
  }

  async function handleSaveSuggestedReminder(msgId: number, rem: SuggestedReminder) {
    try {
      await api.createReminder({
        title: rem.title,
        category: rem.category,
        due_at: rem.dueAt,
        notes: rem.notes,
      });
      setSavedReminderMsgIds((prev) => ({ ...prev, [msgId]: true }));
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save reminder.');
    }
  }

  async function handleClearConversation() {
    stopAllSpeech();
    try {
      await api.clearConversations('voice');
      setMessages([]);
      setRecognizedText('');
      setFollowUps([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to clear conversation.');
    }
  }

  const handleAttachPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      setError('Image must be 6 MB or smaller.');
      return;
    }
    if (attachedPreview) URL.revokeObjectURL(attachedPreview);
    setAttachedFile(file);
    setAttachedPreview(URL.createObjectURL(file));
    setError(null);
    e.target.value = '';
  };

  const phaseMeta: Record<VoicePhase, { label: string; sub: string; ringClass: string }> = {
    idle: {
      label: language === 'te' ? 'మాట్లాడటానికి సిద్ధం' : 'Ready to Listen',
      sub:
        language === 'te'
          ? 'మైక్రోఫోన్ నొక్కి తెలుగు లేదా ఇంగ్లీష్‌లో అడగండి'
          : 'Tap the microphone and speak in English, Telugu, or both',
      ringClass: 'bg-[#155E3A] hover:bg-[#104A2D] text-white shadow-sm',
    },
    listening: {
      label: language === 'te' ? 'వింటోంది... ఆపడానికి మళ్ళీ నొక్కండి' : 'Listening — Tap to Stop',
      sub:
        captureMode === 'studio'
          ? language === 'te'
            ? 'Gemini ఆడియో రికార్డింగ్ జరుగుతోంది'
            : 'Recording audio for multilingual Gemini transcription'
          : language === 'te'
          ? 'ప్రత్యక్ష స్పీచ్ గుర్తింపు చురుకుగా ఉంది'
          : 'Live speech recognition active',
      ringClass: 'bg-[#DC2626] hover:bg-[#B91C1C] text-white ring-8 ring-[#DC2626]/20',
    },
    processing: {
      label: language === 'te' ? 'ఏఐ విశ్లేషిస్తోంది...' : 'Analyzing Your Question',
      sub:
        language === 'te'
          ? 'మీ మొక్కల చరిత్ర & జ్ఞానంతో సమాధానం సిద్ధం చేస్తోంది'
          : 'Consulting your saved plants & botanical knowledge base',
      ringClass: 'bg-[#1F4B35] text-white opacity-90 cursor-wait',
    },
    speaking: {
      label: language === 'te' ? 'సమాధానం వినిపిస్తోంది' : 'Speaking Response',
      sub:
        language === 'te'
          ? 'ఆపడానికి బటన్ నొక్కండి'
          : 'Tap the center button anytime to stop playback',
      ringClass: 'bg-[#0F766E] hover:bg-[#115E59] text-white ring-8 ring-[#0F766E]/20',
    },
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left Studio Voice Console */}
      <section className="xl:col-span-5 bg-white border border-[#DCE5DE] rounded-2xl p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold text-[#112619]">
              {language === 'te' ? 'ఏఐ వాయిస్ అసిస్టెంట్' : 'AI Voice Assistant'}
            </h1>
            <p className="text-xs text-[#5A6E61] mt-0.5">
              {language === 'te'
                ? 'తెలుగు, ఇంగ్లీష్ మరియు మిశ్రమ భాష మద్దతు'
                : 'English, Telugu & mixed-language voice studio'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onAutoSpeakChange(!autoSpeak)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
              autoSpeak
                ? 'bg-[#EFF6F1] text-[#155E3A] border-[#C6DEC9]'
                : 'bg-white text-[#5A6E61] border-[#DCE5DE]'
            }`}
          >
            {autoSpeak ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>{autoSpeak ? (language === 'te' ? 'ఆటో వాయిస్ ఆన్' : 'Auto-Speak On') : language === 'te' ? 'మ్యూట్' : 'Auto-Speak Off'}</span>
          </button>
        </div>

        {/* Speech Capture Engine Switcher */}
        <div className="flex items-center gap-1 p-1 bg-[#F2F6F3] rounded-lg">
          <button
            type="button"
            disabled={!browserSttAvailable}
            onClick={() => setCaptureMode('live')}
            className={`flex-1 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer disabled:opacity-45 ${
              captureMode === 'live'
                ? 'bg-white text-[#112619] shadow-sm'
                : 'text-[#556B5D] hover:text-[#112619]'
            }`}
          >
            {language === 'te' ? 'లైవ్ స్పీచ్ (వేగవంతం)' : 'Live Speech API'}
          </button>
          <button
            type="button"
            onClick={() => setCaptureMode('studio')}
            className={`flex-1 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              captureMode === 'studio'
                ? 'bg-white text-[#112619] shadow-sm'
                : 'text-[#556B5D] hover:text-[#112619]'
            }`}
          >
            {language === 'te' ? 'Gemini ఆడియో (తెలుగు ఉత్తమం)' : 'Gemini Audio (Best Telugu)'}
          </button>
        </div>

        {/* Main Mic Control + Animated Audio Waveform */}
        <div className="flex flex-col items-center justify-center py-6 px-4 bg-[#F7FAF8] border border-[#E5EDE7] rounded-xl text-center">
          <button
            type="button"
            onClick={handleMicToggle}
            disabled={phase === 'processing'}
            aria-label={phaseMeta[phase].label}
            className={`w-24 h-24 rounded-full flex items-center justify-center transition-all duration-200 cursor-pointer ${phaseMeta[phase].ringClass}`}
          >
            {phase === 'processing' ? (
              <Loader2 className="w-9 h-9 animate-spin" />
            ) : phase === 'listening' ? (
              <MicOff className="w-9 h-9" />
            ) : phase === 'speaking' ? (
              <Square className="w-8 h-8 fill-current" />
            ) : (
              <Mic className="w-9 h-9" />
            )}
          </button>

          {/* Animated Waveform Visualizer */}
          <div className="mt-5 h-9 flex items-center justify-center gap-1.5" aria-hidden="true">
            {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((bar) => {
              const active = phase === 'listening' || phase === 'speaking';
              const barColor =
                phase === 'listening'
                  ? 'bg-[#DC2626]'
                  : phase === 'speaking'
                  ? 'bg-[#0F766E]'
                  : 'bg-[#C4D4C8]';
              return (
                <span
                  key={bar}
                  style={{
                    height: active ? `${16 + ((bar * 7) % 18)}px` : '8px',
                    animationDelay: `${bar * 90}ms`,
                  }}
                  className={`w-1.5 rounded-full transition-colors ${barColor} ${
                    active ? 'animate-voice-bar' : ''
                  }`}
                />
              );
            })}
          </div>

          <p className="mt-3 text-sm font-semibold text-[#112619]">{phaseMeta[phase].label}</p>
          <p className="mt-1 text-xs text-[#556B5D] max-w-xs">{phaseMeta[phase].sub}</p>

          {recognizedText && (
            <div className="mt-4 w-full text-left bg-white border border-[#DCE5DE] rounded-lg px-3.5 py-2.5">
              <p className="text-[11px] font-medium text-[#5A6E61]">
                {language === 'te' ? 'గుర్తించిన మాట' : 'Recognized Speech'}
              </p>
              <p className="text-sm text-[#132A1C] mt-0.5">{recognizedText}</p>
            </div>
          )}
        </div>

        {/* Optional Photo Attachment with Voice */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#4A5E51]">
              {language === 'te' ? 'ఫోటో జతచేయండి (ఐచ్ఛికం)' : 'Show a Plant Photo (Optional)'}
            </span>
            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#155E3A] hover:underline cursor-pointer">
              <ImagePlus className="w-3.5 h-3.5" />
              <span>{attachedFile ? 'Replace photo' : 'Attach leaf/plant photo'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAttachPhoto}
                className="sr-only"
              />
            </label>
          </div>
          {attachedPreview && (
            <div className="flex items-center gap-3 p-2.5 bg-[#F6F9F7] border border-[#DCE5DE] rounded-lg">
              <img
                src={attachedPreview}
                alt="Attached plant preview"
                className="w-12 h-12 rounded-md object-cover shrink-0"
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-[#132A1C] truncate">{attachedFile?.name}</p>
                <p className="text-[11px] text-[#5A6E61]">Will be analyzed with your next voice or text question</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  URL.revokeObjectURL(attachedPreview);
                  setAttachedPreview(null);
                  setAttachedFile(null);
                }}
                aria-label="Remove attached photo"
                className="p-1.5 text-[#5A6E61] hover:text-[#B91C1C] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Example Commands */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-[#4A5E51]">
            {language === 'te' ? 'ప్రయత్నించండి (క్లిక్ చేసి అడగండి)' : 'Try Asking'}
          </p>
          <div className="space-y-1.5">
            {EXAMPLE_COMMANDS[language].map((cmd) => (
              <button
                key={cmd}
                type="button"
                disabled={phase === 'processing'}
                onClick={() => submitPrompt(cmd)}
                className="w-full text-left px-3 py-2 rounded-lg text-xs text-[#233D2D] bg-[#F6F9F7] hover:bg-[#EAF2EC] border border-transparent hover:border-[#CDE0D2] transition-colors cursor-pointer disabled:opacity-50"
              >
                “{cmd}”
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Right Conversation Thread + Typed Input */}
      <section className="xl:col-span-7 bg-white border border-[#DCE5DE] rounded-2xl flex flex-col min-h-[600px] max-h-[760px]">
        <div className="px-6 py-4 border-b border-[#E8EFEA] flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[#112619]">
              {language === 'te' ? 'సంభాషణ చరిత్ర' : 'Voice Conversation History'}
            </h2>
            <p className="text-xs text-[#5A6E61]">
              {language === 'te'
                ? 'మీ మొక్కల వివరాలను గుర్తుంచుకుని సమాధానం ఇస్తుంది'
                : 'Context-aware memory linked to your saved plants & recent screenings'}
            </p>
          </div>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleClearConversation}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[#5A6E61] hover:text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{language === 'te' ? 'క్లియర్ చేయి' : 'Clear History'}</span>
            </button>
          )}
        </div>

        {error && (
          <div className="mx-6 mt-4 p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="flex-1">{error}</span>
            <button type="button" onClick={() => setError(null)} aria-label="Dismiss error" className="cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {loadingHistory ? (
            <div className="py-12 text-center text-sm text-[#5A6E61]">Loading voice history...</div>
          ) : messages.length === 0 ? (
            <div className="py-14 text-center max-w-md mx-auto space-y-2">
              <Mic className="w-8 h-8 text-[#96B09F] mx-auto" />
              <p className="text-sm font-medium text-[#132A1C]">
                {language === 'te'
                  ? 'మీ మొదటి ప్రశ్నతో ప్రారంభించండి'
                  : 'Start your first botanical conversation'}
              </p>
              <p className="text-xs text-[#5A6E61] leading-relaxed">
                {language === 'te'
                  ? 'మైక్రోఫోన్ బటన్ నొక్కండి, పక్కన ఉన్న ఉదాహరణను ఎంచుకోండి, లేదా క్రింద టైప్ చేయండి.'
                  : 'Press the microphone button, select an example command, or type a question in English or Telugu below.'}
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              let suggestedReminder: SuggestedReminder | null = null;
              if (msg.metadata_json) {
                try {
                  const meta = JSON.parse(msg.metadata_json);
                  suggestedReminder = meta.suggestedReminder || null;
                } catch {
                  // ignore
                }
              }

              const isUser = msg.role === 'user';
              const isSpeakingThis = speakingMessageId === msg.id && phase === 'speaking';

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      isUser
                        ? 'bg-[#155E3A] text-white'
                        : 'bg-[#F5F8F6] text-[#132A1C] border border-[#E2EAE4]'
                    }`}
                  >
                    {msg.image_url && (
                      <div className="mb-2.5 w-44 h-32 rounded-lg overflow-hidden border border-white/20">
                        <BotanicalImage src={msg.image_url} alt="Uploaded plant" />
                      </div>
                    )}
                    <p className="whitespace-pre-wrap">{msg.content}</p>

                    {!isUser && suggestedReminder && (
                      <div className="mt-3 pt-3 border-t border-[#DCE5DE] flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs text-[#344E3D]">
                          <p className="font-semibold">{suggestedReminder.title}</p>
                          <p className="text-[#5A6E61]">
                            {suggestedReminder.category} ·{' '}
                            {new Date(suggestedReminder.dueAt).toLocaleString(undefined, {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={savedReminderMsgIds[msg.id]}
                          onClick={() => handleSaveSuggestedReminder(msg.id, suggestedReminder!)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                            savedReminderMsgIds[msg.id]
                              ? 'bg-[#DCFCE7] text-[#166534]'
                              : 'bg-[#155E3A] text-white hover:bg-[#104A2D]'
                          }`}
                        >
                          {savedReminderMsgIds[msg.id] ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>{language === 'te' ? 'సేవ్ అయింది' : 'Saved'}</span>
                            </>
                          ) : (
                            <>
                              <BellPlus className="w-3.5 h-3.5" />
                              <span>{language === 'te' ? 'రిమైండర్ సేవ్ చేయి' : 'Save Reminder'}</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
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
                        onClick={() =>
                          isSpeakingThis ? handleStopSpeaking() : handleSpeak(msg.content, msg.id)
                        }
                        className="inline-flex items-center gap-1 font-medium text-[#155E3A] hover:underline cursor-pointer"
                      >
                        {isSpeakingThis ? (
                          <>
                            <Square className="w-3 h-3 fill-current" />
                            <span>{language === 'te' ? 'ఆపండి' : 'Stop'}</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3 h-3" />
                            <span>{language === 'te' ? 'వినండి' : 'Speak'}</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Follow-up suggestions */}
        {followUps.length > 0 && (
          <div className="px-6 py-2 border-t border-[#EFF3F0] flex flex-wrap gap-2">
            {followUps.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => submitPrompt(q)}
                className="text-xs px-3 py-1.5 rounded-lg bg-[#F3F7F4] text-[#1D3E2B] hover:bg-[#E4EFE7] transition-colors cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        {/* Typed Alternative Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitPrompt(typedInput);
          }}
          className="p-4 border-t border-[#E8EFEA] flex items-center gap-2.5"
        >
          <input
            type="text"
            value={typedInput}
            onChange={(e) => setTypedInput(e.target.value)}
            placeholder={
              language === 'te'
                ? 'ఇక్కడ తెలుగు లేదా ఇంగ్లీష్‌లో టైప్ చేయండి...'
                : 'Type a plant question in English or Telugu...'
            }
            disabled={phase === 'processing'}
            className="flex-1 px-4 py-2.5 rounded-xl bg-[#F6F9F7] border border-[#DCE5DE] text-sm text-[#132A1C] placeholder:text-[#7A8F82] focus:outline-none focus:border-[#155E3A]"
          />
          <button
            type="submit"
            disabled={phase === 'processing' || (!typedInput.trim() && !attachedFile)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#155E3A] text-white text-sm font-medium hover:bg-[#104A2D] disabled:opacity-45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {phase === 'processing' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            <span>{language === 'te' ? 'పంపండి' : 'Send'}</span>
          </button>
        </form>
      </section>
    </div>
  );
}
