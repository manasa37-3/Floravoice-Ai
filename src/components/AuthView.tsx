import { AlertCircle, Eye, EyeOff, Leaf, Loader2, Lock, Mail, User } from 'lucide-react';
import { useState } from 'react';
import { api, setAuthToken } from '../lib/api';
import type { AuthUser, Language } from '../types';
import { BotanicalImage } from './BotanicalImage';

interface AuthViewProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  onAuthSuccess: (user: AuthUser) => void;
  onContinueAsGuest?: () => void;
}

const HERO_IMAGE = '/src/assets/images/hero_botanical_conservatory_1797143607516.jpg';

export function AuthView({
  language,
  onLanguageChange,
  onAuthSuccess,
  onContinueAsGuest,
}: AuthViewProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (mode === 'register' && name.trim().length < 2) {
      setError(
        language === 'te'
          ? 'దయచేసి మీ పేరు నమోదు చేయండి (కనీసం 2 అక్షరాలు).'
          : 'Please enter your full name (at least 2 characters).'
      );
      return;
    }
    if (!email.trim() || !password) {
      setError(
        language === 'te'
          ? 'దయచేసి ఇమెయిల్ మరియు పాస్‌వర్డ్ నమోదు చేయండి.'
          : 'Please enter both your email address and password.'
      );
      return;
    }
    if (mode === 'register' && password.length < 6) {
      setError(
        language === 'te'
          ? 'పాస్‌వర్డ్ కనీసం 6 అక్షరాలు ఉండాలి.'
          : 'Password must be at least 6 characters long.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res =
        mode === 'register'
          ? await api.register({ name: name.trim(), email: email.trim(), password, language })
          : await api.login({ email: email.trim(), password });

      setAuthToken(res.token);
      onAuthSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F6F8F6] flex flex-col">
      {/* Minimal Top Bar */}
      <header className="h-16 px-6 lg:px-10 bg-white border-b border-[#DCE5DE] flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-lg bg-[#155E3A] text-white flex items-center justify-center shrink-0">
            <Leaf className="w-4 h-4" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-[#112619] whitespace-nowrap">
            PlantCare AI
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-[#F1F5F2] rounded-lg">
            <button
              type="button"
              onClick={() => onLanguageChange('en')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                language === 'en' ? 'bg-white text-[#112619] shadow-sm' : 'text-[#556B5D]'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => onLanguageChange('te')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                language === 'te' ? 'bg-white text-[#112619] shadow-sm' : 'text-[#556B5D]'
              }`}
            >
              తెలుగు
            </button>
          </div>
        </div>
      </header>

      {/* Main Split Card */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-5xl bg-white border border-[#DCE5DE] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Left Botanical Showcase */}
          <div className="lg:col-span-6 relative min-h-[240px] lg:min-h-[560px] bg-[#EAF2EC]">
            <BotanicalImage
              src={HERO_IMAGE}
              alt="PlantCare AI botanical studio"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0D2115]/90 via-[#0D2115]/35 to-transparent p-7 flex flex-col justify-end text-white space-y-3">
              <p className="text-xs text-white/80 font-medium">
                {language === 'te'
                  ? 'తెలుగు & ఇంగ్లీష్ ఏఐ మొక్కల సహాయకుడు'
                  : 'Bilingual English & Telugu Botanical Workspace'}
              </p>
              <h1 className="text-2xl sm:text-3xl font-semibold leading-tight text-balance">
                {language === 'te'
                  ? 'మీ వ్యక్తిగత మొక్కల చాట్ చరిత్ర & సంరక్షణ ఖాతా'
                  : 'Sign in to keep your plant chat history and care plans private'}
              </h1>
              <p className="text-xs sm:text-sm text-white/85 leading-relaxed">
                {language === 'te'
                  ? 'ప్రతి సంభాషణ, ఫోటో విశ్లేషణ మరియు మొక్కల రిమైండర్‌లను సురక్షితంగా సేవ్ చేసుకోండి.'
                  : 'Access multi-session AI Chat, Voice Assistant, leaf disease screening, and personalized reminders across every visit.'}
              </p>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-center space-y-6">
            <div>
              <h2 className="text-2xl font-semibold text-[#112619]">
                {mode === 'login'
                  ? language === 'te'
                    ? 'మీ ఖాతాలోకి లాగిన్ అవ్వండి'
                    : 'Welcome back'
                  : language === 'te'
                  ? 'కొత్త ఖాతాను సృష్టించండి'
                  : 'Create your account'}
              </h2>
              <p className="text-xs text-[#5A6E61] mt-1">
                {mode === 'login'
                  ? language === 'te'
                    ? 'మీ సేవ్ చేసిన చాట్ చరిత్రను చూడటానికి సైన్ ఇన్ చేయండి.'
                    : 'Sign in with your email to open your saved chat history and garden workspace.'
                  : language === 'te'
                  ? 'ఉచితంగా ఖాతా ప్రారంభించి మీ చాట్ చరిత్రను సేవ్ చేసుకోండి.'
                  : 'Start a private account to save multiple plant chats and personalized care records.'}
              </p>
            </div>

            {/* Mode Segmented Control */}
            <div className="flex items-center gap-1 p-1 bg-[#F2F6F3] rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  mode === 'login' ? 'bg-white text-[#112619] shadow-sm' : 'text-[#556B5D]'
                }`}
              >
                {language === 'te' ? 'లాగిన్' : 'Sign In'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  mode === 'register' ? 'bg-white text-[#112619] shadow-sm' : 'text-[#556B5D]'
                }`}
              >
                {language === 'te' ? 'కొత్త ఖాతా' : 'Create Account'}
              </button>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B] flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <div>
                  <label className="block text-xs font-medium text-[#4A5E51] mb-1.5">
                    {language === 'te' ? 'పూర్తి పేరు' : 'Full Name'}
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#6B7F72] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={language === 'te' ? 'ఉదా: మానస' : 'e.g., Manasa Peddireddi'}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F7FAF8] border border-[#DCE5DE] text-sm text-[#132A1C] focus:outline-none focus:border-[#155E3A]"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#4A5E51] mb-1.5">
                  {language === 'te' ? 'ఇమెయిల్ చిరునామా' : 'Email Address'}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#6B7F72] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F7FAF8] border border-[#DCE5DE] text-sm text-[#132A1C] focus:outline-none focus:border-[#155E3A]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4A5E51] mb-1.5">
                  {language === 'te' ? 'పాస్‌వర్డ్' : 'Password'}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#6B7F72] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      mode === 'register'
                        ? language === 'te'
                          ? 'కనీసం 6 అక్షరాలు'
                          : 'Minimum 6 characters'
                        : '••••••••'
                    }
                    className="w-full pl-10 pr-11 py-2.5 rounded-xl bg-[#F7FAF8] border border-[#DCE5DE] text-sm text-[#132A1C] focus:outline-none focus:border-[#155E3A]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#6B7F72] hover:text-[#112619] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-[#155E3A] text-white text-sm font-semibold hover:bg-[#104A2D] disabled:opacity-50 transition-colors cursor-pointer"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>
                  {mode === 'login'
                    ? language === 'te'
                      ? 'లాగిన్ అవ్వండి'
                      : 'Sign In'
                    : language === 'te'
                    ? 'ఖాతా సృష్టించండి'
                    : 'Create Account'}
                </span>
              </button>
            </form>

            {onContinueAsGuest && (
              <div className="pt-3 border-t border-[#E8EFEA] text-center">
                <button
                  type="button"
                  onClick={onContinueAsGuest}
                  className="text-xs font-medium text-[#4F6356] hover:text-[#155E3A] hover:underline cursor-pointer"
                >
                  {language === 'te'
                    ? 'ప్రస్తుతానికి గెస్ట్‌గా డాష్‌బోర్డ్ చూడండి'
                    : 'Continue browsing as guest (sign in anytime for saved chat history)'}
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
