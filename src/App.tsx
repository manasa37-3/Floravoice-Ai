import {
  AlertCircle,
  Bell,
  BookOpen,
  Camera,
  Droplets,
  Flower2,
  Home,
  Leaf,
  LogIn,
  LogOut,
  Menu,
  MessageSquare,
  Mic,
  Settings,
  ShieldAlert,
  Sprout,
  Stethoscope,
  TrendingUp,
  User,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { AuthView } from './components/AuthView';
import { ChatWorkspaceView } from './components/ChatWorkspaceView';
import { DashboardHome } from './components/DashboardHome';
import { DiseaseDetectionView } from './components/DiseaseDetectionView';
import { FertilizerGuideView } from './components/FertilizerGuideView';
import { GrowthMonitoringView } from './components/GrowthMonitoringView';
import { MyPlantsView } from './components/MyPlantsView';
import { PlantCareGuideView } from './components/PlantCareGuideView';
import { PlantDoctorView } from './components/PlantDoctorView';
import { PlantIdentificationView } from './components/PlantIdentificationView';
import { RemindersView } from './components/RemindersView';
import { SettingsView } from './components/SettingsView';
import { VoiceAssistantView } from './components/VoiceAssistantView';
import { WateringAssistantView } from './components/WateringAssistantView';
import { getNavLabel, NAV_ITEMS, UI_TEXT } from './i18n';
import { api, setAuthToken } from './lib/api';
import type {
  AuthUser,
  BootstrapPayload,
  Language,
  NavSection,
  ReminderRecord,
  UserProfile,
} from './types';

const NAV_ICONS: Record<NavSection, typeof Home> = {
  dashboard: Home,
  chat: MessageSquare,
  voice: Mic,
  identify: Camera,
  disease: ShieldAlert,
  doctor: Stethoscope,
  guide: BookOpen,
  watering: Droplets,
  fertilizer: Sprout,
  'my-plants': Flower2,
  reminders: Bell,
  growth: TrendingUp,
  settings: Settings,
};

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [data, setData] = useState<BootstrapPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [bootError, setBootError] = useState<string | null>(null);
  const [language, setLanguage] = useState<Language>('en');
  const [quickUploadFile, setQuickUploadFile] = useState<File | null>(null);
  const [doctorPrefill, setDoctorPrefill] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [showAuthScreen, setShowAuthScreen] = useState(true);

  const loadBootstrap = useCallback(async () => {
    try {
      const payload = await api.bootstrap();
      setData(payload);
      setLanguage(payload.profile.preferred_language || 'en');
      setBootError(null);
    } catch (err) {
      setBootError(err instanceof Error ? err.message : 'Unable to load PlantCare AI workspace.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  async function handleLanguageToggle(nextLang: Language) {
    setLanguage(nextLang);
    try {
      const updated = await api.updateProfile({ preferred_language: nextLang });
      setData((prev) => (prev ? { ...prev, profile: updated } : prev));
    } catch {
      // keep local switch responsive
    }
  }

  async function handleAutoSpeakChange(enabled: boolean) {
    try {
      const updated = await api.updateProfile({ voice_auto_speak: enabled ? 1 : 0 });
      setData((prev) => (prev ? { ...prev, profile: updated } : prev));
    } catch {
      // ignore
    }
  }

  function handleProfileSaved(updated: UserProfile) {
    setLanguage(updated.preferred_language);
    setData((prev) => (prev ? { ...prev, profile: updated } : prev));
  }

  function handleNavigate(section: NavSection) {
    setActiveSection(section);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleQuickUpload(target: 'identify' | 'disease', file: File) {
    setQuickUploadFile(file);
    handleNavigate(target);
  }

  async function handleToggleReminder(rem: ReminderRecord) {
    await api.updateReminder(rem.id, { completed: rem.completed ? 0 : 1 });
    loadBootstrap();
  }

  function handleAuthSuccess(user: AuthUser) {
    setAuthUser(user);
    setLanguage(user.preferred_language || language);
    setShowAuthScreen(false);
    loadBootstrap();
  }

  async function handleSignOut() {
    try {
      await api.logout();
    } catch {
      // ignore
    }
    setAuthToken(null);
    setAuthUser(null);
    setShowAuthScreen(true);
  }

  if (showAuthScreen) {
    return (
      <AuthView
        language={language}
        onLanguageChange={handleLanguageToggle}
        onAuthSuccess={handleAuthSuccess}
        onContinueAsGuest={() => setShowAuthScreen(false)}
      />
    );
  }

  const t = UI_TEXT[language];
  const pendingCount = data?.analytics.pendingReminders ?? 0;

  const groupedNav: { key: 'core' | 'care' | 'collection'; title: string }[] = [
    { key: 'core', title: t.groupCore },
    { key: 'care', title: t.groupCare },
    { key: 'collection', title: t.groupCollection },
  ];

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Brand Lockup */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-[#E5EDE7] shrink-0">
        <button
          type="button"
          onClick={() => handleNavigate('dashboard')}
          className="flex items-center gap-2.5 text-left cursor-pointer whitespace-nowrap"
        >
          <span className="w-8 h-8 rounded-lg bg-[#155E3A] text-white flex items-center justify-center shrink-0">
            <Leaf className="w-4 h-4" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-[#112619]">
            PlantCare AI
          </span>
        </button>

        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 text-[#5A6E61] hover:text-[#112619] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Main navigation">
        {groupedNav.map((group) => (
          <div key={group.key} className="space-y-1">
            <p className="px-3 text-[11px] font-semibold text-[#6A8072]">{group.title}</p>
            <ul className="space-y-0.5">
              {NAV_ITEMS.filter((item) => item.group === group.key).map((item) => {
                const Icon = NAV_ICONS[item.id];
                const isActive = activeSection === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleNavigate(item.id)}
                      className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        isActive
                          ? 'bg-[#155E3A] text-white'
                          : 'text-[#2D4637] hover:bg-[#EDF4EF] hover:text-[#112619]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#547260]'}`} />
                        <span className="truncate">{language === 'te' ? item.te : item.en}</span>
                      </span>
                      {item.id === 'reminders' && pendingCount > 0 && (
                        <span
                          className={`text-[11px] font-mono-nums ${
                            isActive ? 'text-white/90' : 'text-[#155E3A] font-semibold'
                          }`}
                        >
                          {pendingCount}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Account Card + Language Selector inside Sidebar Footer */}
      <div className="p-4 border-t border-[#E5EDE7] shrink-0 space-y-3">
        {authUser ? (
          <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-[#F4F8F5] border border-[#E2ECE5]">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-full bg-[#155E3A] text-white text-xs font-semibold flex items-center justify-center shrink-0">
                {authUser.name.charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#112619] truncate">{authUser.name}</p>
                <p className="text-[11px] text-[#5A6E61] truncate">{authUser.email}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              title={language === 'te' ? 'లాగ్ అవుట్' : 'Sign Out'}
              aria-label="Sign out"
              className="p-1.5 rounded-lg text-[#5A6E61] hover:text-[#B91C1C] hover:bg-white transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setShowAuthScreen(true)}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-[#EFF6F1] text-[#155E3A] border border-[#CDE0D2] text-xs font-semibold hover:bg-[#E2EFE5] transition-colors cursor-pointer"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>{language === 'te' ? 'లాగిన్ / ఖాతా సృష్టించు' : 'Sign In / Create Account'}</span>
          </button>
        )}

        <div className="flex items-center gap-1 p-1 bg-[#F1F5F2] rounded-lg">
          <button
            type="button"
            onClick={() => handleLanguageToggle('en')}
            className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              language === 'en' ? 'bg-white text-[#112619] shadow-sm' : 'text-[#556B5D]'
            }`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => handleLanguageToggle('te')}
            className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              language === 'te' ? 'bg-white text-[#112619] shadow-sm' : 'text-[#556B5D]'
            }`}
          >
            తెలుగు
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F6F8F6] text-[#132A1C]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 bg-white border-r border-[#DCE5DE] shrink-0 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#0D2115]/45"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full shadow-xl z-10">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean Single-Row Top Bar */}
        <header className="h-16 bg-white border-b border-[#DCE5DE] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#2D4637] hover:bg-[#EFF5F0] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-sm min-w-0 truncate">
              <span className="text-[#6A8072] hidden sm:inline whitespace-nowrap">PlantCare AI</span>
              <span className="text-[#B5C6BA] hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-[#112619] truncate">
                {getNavLabel(activeSection, language)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => handleLanguageToggle(language === 'en' ? 'te' : 'en')}
              className="px-3 py-1.5 rounded-lg border border-[#D6E2D9] text-xs font-medium text-[#233D2D] hover:bg-[#F2F6F3] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {language === 'en' ? 'తెలుగు' : 'English'}
            </button>

            {authUser ? (
              <button
                type="button"
                onClick={() => handleNavigate('chat')}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#155E3A] text-white text-xs font-medium hover:bg-[#104A2D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>{language === 'te' ? 'ఏఐ చాట్' : 'AI Chat'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowAuthScreen(true)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#155E3A] text-white text-xs font-medium hover:bg-[#104A2D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <User className="w-3.5 h-3.5" />
                <span>{language === 'te' ? 'లాగిన్' : 'Sign In'}</span>
              </button>
            )}
          </div>
        </header>

        {/* Main Content Viewport */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1280px] w-full mx-auto">
          {loading ? (
            <div className="py-24 text-center space-y-2">
              <Leaf className="w-8 h-8 text-[#155E3A] mx-auto animate-pulse" />
              <p className="text-sm text-[#5A6E61]">Loading PlantCare AI workspace...</p>
            </div>
          ) : bootError || !data ? (
            <div className="max-w-lg mx-auto my-16 p-6 bg-white border border-[#FECACA] rounded-2xl text-center space-y-3">
              <AlertCircle className="w-8 h-8 text-[#DC2626] mx-auto" />
              <h2 className="text-base font-semibold text-[#112619]">Unable to Connect to Server</h2>
              <p className="text-xs text-[#5A6E61]">{bootError}</p>
              <button
                type="button"
                onClick={loadBootstrap}
                className="px-4 py-2 rounded-lg bg-[#155E3A] text-white text-xs font-medium cursor-pointer"
              >
                Retry Connection
              </button>
            </div>
          ) : (
            <>
              {activeSection === 'dashboard' && (
                <DashboardHome
                  language={language}
                  userName={authUser ? authUser.name : data.profile.name}
                  analytics={data.analytics}
                  plants={data.plants}
                  reminders={data.reminders}
                  analyses={data.analyses}
                  apiReady={data.apiReady}
                  onNavigate={handleNavigate}
                  onQuickUpload={handleQuickUpload}
                  onToggleReminder={handleToggleReminder}
                />
              )}

              {activeSection === 'chat' && (
                <ChatWorkspaceView
                  language={language}
                  ttsEngine={data.profile.tts_engine}
                  authUser={authUser}
                  onRequestLogin={() => setShowAuthScreen(true)}
                  onDataChanged={loadBootstrap}
                />
              )}

              {activeSection === 'voice' && (
                <VoiceAssistantView
                  language={language}
                  ttsEngine={data.profile.tts_engine}
                  autoSpeak={Boolean(data.profile.voice_auto_speak)}
                  onAutoSpeakChange={handleAutoSpeakChange}
                  onDataChanged={loadBootstrap}
                />
              )}

              {activeSection === 'identify' && (
                <PlantIdentificationView
                  language={language}
                  ttsEngine={data.profile.tts_engine}
                  initialFile={quickUploadFile}
                  onConsumeInitialFile={() => setQuickUploadFile(null)}
                  history={data.analyses}
                  onDataChanged={loadBootstrap}
                />
              )}

              {activeSection === 'disease' && (
                <DiseaseDetectionView
                  language={language}
                  ttsEngine={data.profile.tts_engine}
                  plants={data.plants}
                  history={data.analyses}
                  onDataChanged={loadBootstrap}
                  onConsultDoctor={(question) => {
                    setDoctorPrefill(question);
                    handleNavigate('doctor');
                  }}
                />
              )}

              {activeSection === 'doctor' && (
                <PlantDoctorView
                  language={language}
                  ttsEngine={data.profile.tts_engine}
                  plants={data.plants}
                  prefillQuestion={doctorPrefill}
                  onConsumePrefill={() => setDoctorPrefill(null)}
                />
              )}

              {activeSection === 'guide' && (
                <PlantCareGuideView language={language} onDataChanged={loadBootstrap} />
              )}

              {activeSection === 'watering' && (
                <WateringAssistantView
                  language={language}
                  ttsEngine={data.profile.tts_engine}
                  climate={data.profile.location_climate}
                  plants={data.plants}
                  careLogs={data.careLogs}
                  onDataChanged={loadBootstrap}
                />
              )}

              {activeSection === 'fertilizer' && (
                <FertilizerGuideView
                  language={language}
                  ttsEngine={data.profile.tts_engine}
                  plants={data.plants}
                />
              )}

              {activeSection === 'my-plants' && (
                <MyPlantsView
                  language={language}
                  plants={data.plants}
                  careLogs={data.careLogs}
                  analyses={data.analyses}
                  onDataChanged={loadBootstrap}
                />
              )}

              {activeSection === 'reminders' && (
                <RemindersView
                  language={language}
                  plants={data.plants}
                  reminders={data.reminders}
                  onDataChanged={loadBootstrap}
                />
              )}

              {activeSection === 'growth' && (
                <GrowthMonitoringView
                  language={language}
                  ttsEngine={data.profile.tts_engine}
                  plants={data.plants}
                  entries={data.growthEntries}
                  onDataChanged={loadBootstrap}
                />
              )}

              {activeSection === 'settings' && (
                <SettingsView
                  profile={data.profile}
                  apiReady={data.apiReady}
                  onProfileSaved={handleProfileSaved}
                  onDataChanged={loadBootstrap}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
