import {
  AlertCircle,
  BellPlus,
  Check,
  Edit2,
  History,
  ImagePlus,
  Loader2,
  Lock,
  MessageSquare,
  MessageSquarePlus,
  Mic,
  MicOff,
  Search,
  Send,
  Square,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import {
  getSpeechRecognitionConstructor,
  speakText,
  stopAllSpeech,
  type BrowserSpeechRecognition,
} from '../lib/speech';
import type {
  AuthUser,
  ChatMessage,
  ChatSession,
  Language,
  SuggestedReminder,
} from '../types';
import { BotanicalImage } from './BotanicalImage';

interface ChatWorkspaceViewProps {
  language: Language;
  ttsEngine: 'gemini' | 'browser';
  authUser: AuthUser | null;
  onRequestLogin: () => void;
  onDataChanged: () => void;
}

const STARTER_PROMPTS: Record<Language, string[]> = {
  en: [
    'Why are my tomato plant leaves curling and turning yellow?',
    'Give me an organic watering and compost plan for Holy Basil (Tulsi).',
    'How do I tell if my indoor Monstera is overwatered?',
    'Remind me to inspect my rose leaves for pests tomorrow at 9 AM.',
  ],
  te: [
    'నా టమాటా మొక్క ఆకులు ముడుచుకుపోయి పసుపు రంగులోకి మారుతున్నాయి, ఏమి చేయాలి?',
    'తులసి మొక్కకు సేంద్రీయ ఎరువులు మరియు నీటి సంరక్షణ చెప్పండి.',
    'ఇండోర్ మొక్కకు నీరు ఎక్కువైందో లేదో ఎలా తెలుసుకోవాలి?',
    'రేపు ఉదయం 9 గంటలకు గులాబీ ఆకులను తనిఖీ చేయమని రిమైండర్ పెట్టండి.',
  ],
};

export function ChatWorkspaceView({
  language,
  ttsEngine,
  authUser,
  onRequestLogin,
  onDataChanged,
}: ChatWorkspaceViewProps) {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [input, setInput] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<number | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [speakingMsgId, setSpeakingMsgId] = useState<number | null>(null);
  const [savedReminderIds, setSavedReminderIds] = useState<Record<number, boolean>>({});
  const [followUps, setFollowUps] = useState<string[]>([]);
  const [listeningVoice, setListeningVoice] = useState(false);
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState(false);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const fetchSessions = useCallback(
    async (q = '') => {
      if (!authUser) return;
      setLoadingSessions(true);
      try {
        const res = await api.listChatSessions(q);
        setSessions(res.sessions);
        setActiveSessionId((prev) => {
          if (prev && res.sessions.some((s) => s.id === prev)) return prev;
          return res.sessions[0]?.id ?? null;
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not load chat history.');
      } finally {
        setLoadingSessions(false);
      }
    },
    [authUser]
  );

  useEffect(() => {
    if (!authUser) {
      setSessions([]);
      setActiveSessionId(null);
      setMessages([]);
      return;
    }
    const timer = setTimeout(() => {
      fetchSessions(searchQuery);
    }, 180);
    return () => clearTimeout(timer);
  }, [authUser, searchQuery, fetchSessions]);

  useEffect(() => {
    if (!authUser || !activeSessionId) {
      setMessages([]);
      return;
    }
    let active = true;
    setLoadingMessages(true);
    setFollowUps([]);
    api
      .getChatMessages(activeSessionId)
      .then((res) => {
        if (active) setMessages(res.messages);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load messages.');
      })
      .finally(() => {
        if (active) setLoadingMessages(false);
      });
    return () => {
      active = false;
    };
  }, [authUser, activeSessionId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  useEffect(() => {
    return () => {
      stopAllSpeech();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  async function handleNewChat() {
    if (!authUser) return;
    setError(null);
    try {
      const defaultTitle = language === 'te' ? 'కొత్త మొక్క చాట్' : 'New Plant Chat';
      const { session } = await api.createChatSession(defaultTitle, language);
      setSessions((prev) => [session, ...prev]);
      setActiveSessionId(session.id);
      setMessages([]);
      setFollowUps([]);
      setMobileHistoryOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start a new chat.');
    }
  }

  async function handleSend(textOverride?: string) {
    if (!authUser) return;
    const text = (textOverride ?? input).trim();
    if (!text && !photoFile) {
      setError(
        language === 'te'
          ? 'దయచేసి సందేశం టైప్ చేయండి లేదా మొక్క ఫోటో జతచేయండి.'
          : 'Please type a message or attach a plant photograph.'
      );
      return;
    }

    setError(null);
    setSending(true);
    try {
      let targetSessionId = activeSessionId;
      if (!targetSessionId) {
        const defaultTitle = language === 'te' ? 'కొత్త మొక్క చాట్' : 'New Plant Chat';
        const { session } = await api.createChatSession(defaultTitle, language);
        targetSessionId = session.id;
        setSessions((prev) => [session, ...prev]);
        setActiveSessionId(session.id);
      }

      const res = await api.sendChatMessage({
        sessionId: targetSessionId,
        message: text,
        language,
        imageFile: photoFile,
      });

      setMessages((prev) => [...prev, res.userMessage, res.assistantMessage]);
      setFollowUps(res.followUpSuggestions || []);
      setSessions((prev) => {
        const filtered = prev.filter((s) => s.id !== res.session.id);
        return [res.session, ...filtered];
      });

      setInput('');
      setPhotoFile(null);
      if (photoPreview) {
        URL.revokeObjectURL(photoPreview);
        setPhotoPreview(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send chat message.');
    } finally {
      setSending(false);
    }
  }

  async function handleSaveRename(sessionId: number) {
    const clean = renameDraft.trim();
    if (!clean) {
      setRenamingId(null);
      return;
    }
    try {
      const { session } = await api.renameChatSession(sessionId, clean);
      setSessions((prev) => prev.map((s) => (s.id === sessionId ? session : s)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not rename chat.');
    } finally {
      setRenamingId(null);
    }
  }

  async function handleDeleteSession(sessionId: number) {
    try {
      await api.deleteChatSession(sessionId);
      setSessions((prev) => {
        const next = prev.filter((s) => s.id !== sessionId);
        if (activeSessionId === sessionId) {
          setActiveSessionId(next[0]?.id ?? null);
        }
        return next;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete chat.');
    }
  }

  async function handleSaveReminder(msgId: number, rem: SuggestedReminder) {
    try {
      await api.createReminder({
        title: rem.title,
        category: rem.category,
        due_at: rem.dueAt,
        notes: rem.notes,
      });
      setSavedReminderIds((prev) => ({ ...prev, [msgId]: true }));
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save reminder.');
    }
  }

  async function handleSpeak(msg: ChatMessage) {
    if (speakingMsgId === msg.id) {
      stopAllSpeech();
      setSpeakingMsgId(null);
      return;
    }
    setSpeakingMsgId(msg.id);
    try {
      await speakText({
        text: msg.content,
        language,
        engine: ttsEngine,
        onStart: () => setSpeakingMsgId(msg.id),
        onEnd: () => setSpeakingMsgId(null),
      });
    } catch {
      setSpeakingMsgId(null);
    }
  }

  function handleToggleVoiceInput() {
    if (listeningVoice && recognitionRef.current) {
      recognitionRef.current.stop();
      setListeningVoice(false);
      return;
    }
    const Ctor = getSpeechRecognitionConstructor();
    if (!Ctor) {
      setError('Live microphone dictation is unavailable in this browser. Type your message below or use Voice Assistant.');
      return;
    }
    setError(null);
    const rec = new Ctor();
    rec.lang = language === 'te' ? 'te-IN' : 'en-IN';
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onresult = (ev) => {
      let combined = '';
      for (let i = 0; i < ev.results.length; i++) {
        combined += ev.results[i][0].transcript;
      }
      setInput(combined.trim());
    };
    rec.onerror = () => {
      setListeningVoice(false);
    };
    rec.onend = () => {
      setListeningVoice(false);
      recognitionRef.current = null;
    };
    recognitionRef.current = rec;
    setListeningVoice(true);
    try {
      rec.start();
    } catch {
      setListeningVoice(false);
    }
  }

  // Gate for unauthenticated guest visitors
  if (!authUser) {
    return (
      <div className="bg-white border border-[#DCE5DE] rounded-2xl p-8 sm:p-12 max-w-xl mx-auto my-8 text-center space-y-5">
        <div className="w-14 h-14 rounded-2xl bg-[#EFF6F1] text-[#155E3A] flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <div className="space-y-2">
          <h1 className="text-xl font-semibold text-[#112619]">
            {language === 'te'
              ? 'మీ వ్యక్తిగత చాట్ & చాట్ చరిత్ర కోసం లాగిన్ అవ్వండి'
              : 'Sign in to open AI Chat & Persistent Chat History'}
          </h1>
          <p className="text-sm text-[#5A6E61] leading-relaxed">
            {language === 'te'
              ? 'మీ ఖాతాలోకి లాగిన్ అయితే ప్రతి చాట్ సురక్షితంగా సేవ్ అవుతుంది. మీరు ఎప్పుడైనా పాత చాట్‌లను వెతికి తిరిగి కొనసాగించవచ్చు.'
              : 'Each signed-in account gets its own private multi-session Chat History stored securely in SQLite—search past threads, rename chats, attach leaf photos, and continue anytime.'}
          </p>
        </div>
        <button
          type="button"
          onClick={onRequestLogin}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#155E3A] text-white text-sm font-semibold hover:bg-[#104A2D] transition-colors cursor-pointer"
        >
          <MessageSquare className="w-4 h-4" />
          <span>{language === 'te' ? 'లాగిన్ / కొత్త ఖాతా' : 'Sign In or Create Account'}</span>
        </button>
      </div>
    );
  }

  const activeSession = sessions.find((s) => s.id === activeSessionId) || null;

  const renderHistoryList = () => (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-[#E8EFEA] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-[#155E3A]" />
            <h2 className="text-sm font-semibold text-[#112619]">
              {language === 'te' ? 'చాట్ చరిత్ర' : 'Chat History'}
            </h2>
          </div>
          <span className="text-xs font-mono-nums text-[#5A6E61]">{sessions.length}</span>
        </div>

        <button
          type="button"
          onClick={handleNewChat}
          className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#155E3A] text-white text-xs font-semibold hover:bg-[#104A2D] transition-colors cursor-pointer"
        >
          <MessageSquarePlus className="w-4 h-4" />
          <span>{language === 'te' ? 'కొత్త చాట్ ప్రారంభించు' : 'New Chat'}</span>
        </button>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#6B7F72] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={language === 'te' ? 'పాత చాట్ వెతకండి...' : 'Search chat history...'}
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#F7FAF8] border border-[#DCE5DE] text-xs text-[#132A1C] focus:outline-none focus:border-[#155E3A]"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto divide-y divide-[#EEF3EF]">
        {loadingSessions ? (
          <div className="p-6 text-center text-xs text-[#5A6E61]">Loading history...</div>
        ) : sessions.length === 0 ? (
          <div className="p-6 text-center space-y-1.5">
            <p className="text-xs font-medium text-[#233D2D]">
              {searchQuery
                ? 'No matching chats found'
                : language === 'te'
                ? 'ఇంకా చాట్ చరిత్ర లేదు'
                : 'No saved chats yet'}
            </p>
            <p className="text-[11px] text-[#6B7F72]">
              {language === 'te'
                ? 'మొక్కల గురించి ఏదైనా అడిగి మీ మొదటి చాట్ ప్రారంభించండి.'
                : 'Send your first message to automatically create and save a chat thread.'}
            </p>
          </div>
        ) : (
          sessions.map((session) => {
            const isSelected = session.id === activeSessionId;
            const isRenaming = renamingId === session.id;
            return (
              <div
                key={session.id}
                onClick={() => {
                  if (!isRenaming) {
                    setActiveSessionId(session.id);
                    setMobileHistoryOpen(false);
                  }
                }}
                className={`group px-4 py-3.5 transition-colors cursor-pointer ${
                  isSelected ? 'bg-[#EFF6F1]' : 'hover:bg-[#F8FBF9]'
                }`}
              >
                {isRenaming ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSaveRename(session.id);
                    }}
                    onClick={(e) => e.stopPropagation()}
                    className="flex items-center gap-1.5"
                  >
                    <input
                      type="text"
                      autoFocus
                      value={renameDraft}
                      onChange={(e) => setRenameDraft(e.target.value)}
                      className="flex-1 px-2 py-1 text-xs rounded border border-[#155E3A] bg-white focus:outline-none"
                    />
                    <button
                      type="submit"
                      aria-label="Save title"
                      className="p-1 text-[#155E3A] cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setRenamingId(null)}
                      aria-label="Cancel rename"
                      className="p-1 text-[#6B7F72] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </form>
                ) : (
                  <>
                    <div className="flex items-start justify-between gap-2">
                      <p
                        className={`text-xs font-semibold truncate ${
                          isSelected ? 'text-[#155E3A]' : 'text-[#132A1C]'
                        }`}
                      >
                        {session.title}
                      </p>
                      <div className="flex items-center gap-0.5 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity shrink-0">
                        <button
                          type="button"
                          aria-label="Rename chat"
                          onClick={(e) => {
                            e.stopPropagation();
                            setRenamingId(session.id);
                            setRenameDraft(session.title);
                          }}
                          className="p-1 text-[#5A6E61] hover:text-[#112619] cursor-pointer"
                        >
                          <Edit2 className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          aria-label="Delete chat"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteSession(session.id);
                          }}
                          className="p-1 text-[#5A6E61] hover:text-[#B91C1C] cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    {session.last_message_preview && (
                      <p className="text-[11px] text-[#5A6E61] truncate mt-1">
                        {session.last_message_preview}
                      </p>
                    )}

                    <div className="mt-1.5 flex items-center gap-1.5 text-[10px] text-[#7B9082] font-mono-nums">
                      <span>{session.message_count} msgs</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {new Date(session.updated_at).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    </div>
                  </>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch min-h-[640px] max-h-[780px]">
      {/* Desktop Chat History Sidebar */}
      <aside className="hidden lg:flex lg:col-span-4 xl:col-span-3 bg-white border border-[#DCE5DE] rounded-2xl flex-col overflow-hidden">
        {renderHistoryList()}
      </aside>

      {/* Mobile Chat History Drawer */}
      {mobileHistoryOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#0D2115]/45"
            onClick={() => setMobileHistoryOpen(false)}
          />
          <aside className="relative w-80 max-w-[85vw] bg-white h-full shadow-xl z-10 flex flex-col">
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#E8EFEA]">
              <span className="text-sm font-semibold text-[#112619]">Chat History</span>
              <button
                type="button"
                onClick={() => setMobileHistoryOpen(false)}
                className="p-1 text-[#5A6E61] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-hidden">{renderHistoryList()}</div>
          </aside>
        </div>
      )}

      {/* Main Active Chat Window */}
      <section className="lg:col-span-8 xl:col-span-9 bg-white border border-[#DCE5DE] rounded-2xl flex flex-col overflow-hidden min-h-[600px]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E8EFEA] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileHistoryOpen(true)}
              className="lg:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#F2F6F3] text-xs font-medium text-[#132A1C] cursor-pointer shrink-0"
            >
              <History className="w-3.5 h-3.5 text-[#155E3A]" />
              <span>History ({sessions.length})</span>
            </button>
            <div className="min-w-0">
              <h1 className="text-base font-semibold text-[#112619] truncate">
                {activeSession
                  ? activeSession.title
                  : language === 'te'
                  ? 'ప్లాంట్‌కేర్ ఏఐ చాట్'
                  : 'PlantCare AI Chat'}
              </h1>
              <p className="text-xs text-[#5A6E61] truncate">
                {language === 'te'
                  ? `${authUser.name} ఖాతాకు సేవ్ చేయబడుతోంది · తెలుగు & ఇంగ్లీష్`
                  : `Saved privately to ${authUser.email} · English & Telugu supported`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleNewChat}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D4E0D7] text-xs font-medium text-[#155E3A] hover:bg-[#EFF5F0] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <MessageSquarePlus className="w-3.5 h-3.5" />
            <span>{language === 'te' ? 'కొత్త చాట్' : 'New Chat'}</span>
          </button>
        </div>

        {error && (
          <div className="mx-5 mt-3 p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span className="flex-1">{error}</span>
            <button type="button" onClick={() => setError(null)} className="cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
          {loadingMessages ? (
            <div className="py-16 text-center text-sm text-[#5A6E61]">Loading conversation...</div>
          ) : messages.length === 0 ? (
            <div className="py-10 max-w-lg mx-auto space-y-5 text-center">
              <div className="space-y-1.5">
                <MessageSquare className="w-8 h-8 text-[#96B09F] mx-auto" />
                <h2 className="text-base font-semibold text-[#112619]">
                  {language === 'te'
                    ? `హాయ్ ${authUser.name}! ఈ రోజు మీ మొక్కల గురించి ఏమి అడగాలనుకుంటున్నారు?`
                    : `Hi ${authUser.name}, how can PlantCare AI help your plants today?`}
                </h2>
                <p className="text-xs text-[#5A6E61] leading-relaxed">
                  {language === 'te'
                    ? 'తెలుగు, ఇంగ్లీష్ లేదా మిశ్రమ భాషలో ప్రశ్నలు అడగండి, ఫోటో అప్‌లోడ్ చేయండి — ప్రతి చాట్ మీ చరిత్రలో సేవ్ అవుతుంది.'
                    : 'Ask in English, Telugu, or mixed Tenglish, attach a leaf photo, or set a watering reminder. Every thread is saved in your Chat History.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
                {STARTER_PROMPTS[language].map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={sending}
                    onClick={() => handleSend(prompt)}
                    className="p-3 rounded-xl bg-[#F7FAF8] hover:bg-[#EAF2EC] border border-[#E2ECE5] text-xs text-[#233D2D] leading-relaxed transition-colors cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === 'user';
              let suggestedReminder: SuggestedReminder | null = null;
              if (msg.metadata_json) {
                try {
                  const meta = JSON.parse(msg.metadata_json);
                  suggestedReminder = meta.suggestedReminder || null;
                } catch {
                  // ignore
                }
              }

              return (
                <div key={msg.id} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      isUser
                        ? 'bg-[#155E3A] text-white'
                        : 'bg-[#F5F8F6] text-[#132A1C] border border-[#E2EAE4]'
                    }`}
                  >
                    {msg.image_url && (
                      <div className="mb-2.5 w-48 h-36 rounded-lg overflow-hidden border border-white/20">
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
                          disabled={savedReminderIds[msg.id]}
                          onClick={() => handleSaveReminder(msg.id, suggestedReminder!)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                            savedReminderIds[msg.id]
                              ? 'bg-[#DCFCE7] text-[#166534]'
                              : 'bg-[#155E3A] text-white hover:bg-[#104A2D]'
                          }`}
                        >
                          {savedReminderIds[msg.id] ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Saved</span>
                            </>
                          ) : (
                            <>
                              <BellPlus className="w-3.5 h-3.5" />
                              <span>Save Reminder</span>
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
                        onClick={() => handleSpeak(msg)}
                        className="inline-flex items-center gap-1 font-medium text-[#155E3A] hover:underline cursor-pointer"
                      >
                        {speakingMsgId === msg.id ? (
                          <>
                            <Square className="w-3 h-3 fill-current" />
                            <span>Stop</span>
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

          {sending && (
            <div className="flex items-center gap-2 text-xs text-[#5A6E61]">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#155E3A]" />
              <span>{language === 'te' ? 'PlantCare AI సమాధానం సిద్ధం చేస్తోంది...' : 'PlantCare AI is replying...'}</span>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Follow-ups */}
        {followUps.length > 0 && (
          <div className="px-5 py-2 border-t border-[#EFF3F0] flex flex-wrap gap-2">
            {followUps.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => handleSend(q)}
                className="text-xs px-3 py-1.5 rounded-lg bg-[#F3F7F4] text-[#1D3E2B] hover:bg-[#E4EFE7] cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        {/* Composer */}
        <div className="p-4 border-t border-[#E8EFEA] space-y-2.5">
          {photoPreview && (
            <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-[#F6F9F7] border border-[#DCE5DE]">
              <img src={photoPreview} alt="Attached preview" className="w-10 h-10 rounded object-cover" />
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

            <button
              type="button"
              onClick={handleToggleVoiceInput}
              title={listeningVoice ? 'Stop voice input' : 'Dictate by voice'}
              className={`p-2.5 rounded-xl border shrink-0 cursor-pointer transition-colors ${
                listeningVoice
                  ? 'bg-[#DC2626] border-[#DC2626] text-white'
                  : 'bg-[#F6F9F7] border-[#DCE5DE] text-[#155E3A] hover:bg-[#EAF2EC]'
              }`}
            >
              {listeningVoice ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                language === 'te'
                  ? 'తెలుగు లేదా ఇంగ్లీష్‌లో చాట్ చేయండి...'
                  : 'Message PlantCare AI in English, Telugu, or Tenglish...'
              }
              disabled={sending}
              className="flex-1 px-4 py-2.5 rounded-xl bg-[#F6F9F7] border border-[#DCE5DE] text-sm text-[#132A1C] focus:outline-none focus:border-[#155E3A]"
            />

            <button
              type="submit"
              disabled={sending || (!input.trim() && !photoFile)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#155E3A] text-white text-sm font-medium hover:bg-[#104A2D] disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              <span>{language === 'te' ? 'పంపండి' : 'Send'}</span>
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
