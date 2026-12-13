import {
  ArrowRight,
  Bell,
  BookOpen,
  Camera,
  Droplets,
  Leaf,
  MessageSquare,
  Mic,
  ShieldAlert,
  Sprout,
  Stethoscope,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { UI_TEXT } from '../i18n';
import type {
  DashboardAnalytics,
  Language,
  NavSection,
  PlantAnalysisRecord,
  PlantRecord,
  ReminderRecord,
} from '../types';
import { BotanicalImage } from './BotanicalImage';

interface DashboardHomeProps {
  language: Language;
  userName: string;
  analytics: DashboardAnalytics;
  plants: PlantRecord[];
  reminders: ReminderRecord[];
  analyses: PlantAnalysisRecord[];
  apiReady: boolean;
  onNavigate: (section: NavSection) => void;
  onQuickUpload: (target: 'identify' | 'disease', file: File) => void;
  onToggleReminder: (reminder: ReminderRecord) => void;
}

const HERO_IMAGE = '/src/assets/images/hero_botanical_conservatory_1797143607516.jpg';

export function DashboardHome({
  language,
  userName,
  analytics,
  plants,
  reminders,
  analyses,
  apiReady,
  onNavigate,
  onQuickUpload,
  onToggleReminder,
}: DashboardHomeProps) {
  const t = UI_TEXT[language];
  const pendingList = reminders.filter((r) => !r.completed).slice(0, 4);
  const recentAnalyses = analyses.slice(0, 4);

  const quickModules: {
    id: NavSection;
    title: string;
    subtitle: string;
    icon: typeof Mic;
  }[] = [
    {
      id: 'chat',
      title: language === 'te' ? 'ఏఐ చాట్ & చరిత్ర' : 'AI Chat & History',
      subtitle:
        language === 'te'
          ? 'సేవ్ చేసిన చరిత్రతో బహుళ చాట్ సంభాషణలు'
          : 'Multi-session plant chat with saved history',
      icon: MessageSquare,
    },
    {
      id: 'voice',
      title: language === 'te' ? 'వాయిస్ అసిస్టెంట్' : 'Voice Assistant',
      subtitle: language === 'te' ? 'తెలుగు & ఇంగ్లీష్ మాటల సహాయం' : 'Speak in English or Telugu',
      icon: Mic,
    },
    {
      id: 'identify',
      title: language === 'te' ? 'మొక్క గుర్తింపు' : 'Plant Identification',
      subtitle: language === 'te' ? 'ఫోటో నుండి జాతి & సంరక్షణ' : 'Species & care from a photo',
      icon: Camera,
    },
    {
      id: 'disease',
      title: language === 'te' ? 'వ్యాధి నిర్ధారణ' : 'Disease Screening',
      subtitle: language === 'te' ? 'ఆకుల లక్షణాల ఏఐ పరీక్ష' : 'Cautious leaf symptom analysis',
      icon: ShieldAlert,
    },
    {
      id: 'doctor',
      title: language === 'te' ? 'ప్లాంట్ డాక్టర్' : 'AI Plant Doctor',
      subtitle: language === 'te' ? 'సమస్యలకు వ్యక్తిగత సలహా' : 'Context-aware plant Q&A',
      icon: Stethoscope,
    },
    {
      id: 'watering',
      title: language === 'te' ? 'నీటిపారుదల సహాయకుడు' : 'Smart Watering',
      subtitle: language === 'te' ? 'మొక్కల వారీగా నీటి ప్రణాళిక' : 'Tailored moisture schedules',
      icon: Droplets,
    },
  ];

  const handleQuickFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onQuickUpload('identify', file);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-8">
      {/* Hero Banner Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch bg-white border border-[#DCE5DE] rounded-2xl overflow-hidden">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#4F6356]">
              <span>{language === 'te' ? `స్వాగతం, ${userName}` : `Welcome back, ${userName}`}</span>
              <span aria-hidden="true">·</span>
              <span>
                {apiReady
                  ? language === 'te'
                    ? 'జెమిని మల్టీమోడల్ ఏఐ సిద్ధంగా ఉంది'
                    : 'Gemini Multimodal AI Ready'
                  : language === 'te'
                  ? 'API కీ సెటప్ అవసరం'
                  : 'API Key Setup Needed'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{language === 'te' ? 'తెలుగు & ఇంగ్లీష్' : 'English & Telugu'}</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#112619] text-balance leading-tight">
              {t.welcomeTitle}
            </h1>

            <p className="text-sm sm:text-[15px] text-[#4A5E51] leading-relaxed max-w-2xl">
              {t.welcomeSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('chat')}
              className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-xl bg-[#155E3A] text-white text-sm font-medium hover:bg-[#104A2D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <MessageSquare className="w-4 h-4" />
              <span>{language === 'te' ? 'ఏఐ చాట్ ప్రారంభించు' : 'Open AI Chat'}</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('voice')}
              className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-[#F2F6F3] text-[#132A1C] border border-[#D4E0D7] text-sm font-medium hover:bg-[#E7F0E9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Mic className="w-4 h-4 text-[#155E3A]" />
              <span>{t.startVoice}</span>
            </button>

            <label className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-[#F2F6F3] text-[#132A1C] border border-[#D4E0D7] text-sm font-medium hover:bg-[#E7F0E9] transition-colors whitespace-nowrap shrink-0 cursor-pointer">
              <Camera className="w-4 h-4 text-[#155E3A]" />
              <span>{t.uploadPlantPhoto}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleQuickFileChange}
                className="sr-only"
              />
            </label>

            <button
              type="button"
              onClick={() => onNavigate('disease')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-[#155E3A] hover:text-[#0E3F27] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{language === 'te' ? 'ఆకు వ్యాధి పరీక్ష' : 'Screen Leaf Disease'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[220px] lg:min-h-full bg-[#EAF2EC]">
          <BotanicalImage
            src={HERO_IMAGE}
            alt="Sunlit botanical conservatory table with healthy potted Monstera, Tomato, and Holy Basil plants"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0D2115]/80 via-[#0D2115]/35 to-transparent p-4">
            <p className="text-xs text-white/95 font-medium">
              {language === 'te'
                ? 'వాయిస్ + ఫోటో + శాస్త్రీయ సంరక్షణ మార్గదర్శి'
                : 'Multimodal Voice, Vision & Persistent Care Studio'}
            </p>
          </div>
        </div>
      </section>

      {/* 4-Column KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('my-plants')}
          className="text-left bg-white border border-[#DCE5DE] rounded-xl p-5 hover:border-[#155E3A]/40 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-[#53685B]">{t.totalPlants}</p>
          <p className="mt-2 text-3xl font-semibold text-[#112619] font-mono-nums">
            {analytics.totalPlants}
          </p>
          <p className="mt-1 text-xs text-[#53685B]">
            {analytics.healthyPlants} {language === 'te' ? 'ఆరోగ్యంగా ఉన్నాయి' : 'currently healthy'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('reminders')}
          className="text-left bg-white border border-[#DCE5DE] rounded-xl p-5 hover:border-[#155E3A]/40 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-[#53685B]">{t.pendingReminders}</p>
          <p className="mt-2 text-3xl font-semibold text-[#112619] font-mono-nums">
            {analytics.pendingReminders}
          </p>
          <p
            className={`mt-1 text-xs ${
              analytics.overdueReminders > 0 ? 'text-[#B45309] font-medium' : 'text-[#53685B]'
            }`}
          >
            {analytics.overdueReminders > 0
              ? language === 'te'
                ? `${analytics.overdueReminders} గడువు దాటినవి`
                : `${analytics.overdueReminders} overdue now`
              : language === 'te'
              ? 'అన్నీ సమయానికి ఉన్నాయి'
              : 'All on schedule'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('identify')}
          className="text-left bg-white border border-[#DCE5DE] rounded-xl p-5 hover:border-[#155E3A]/40 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-[#53685B]">{t.analysesLogged}</p>
          <p className="mt-2 text-3xl font-semibold text-[#112619] font-mono-nums">
            {analytics.totalAnalyses}
          </p>
          <p className="mt-1 text-xs text-[#53685B]">
            {language === 'te' ? 'గుర్తింపు & వ్యాధి పరీక్షలు' : 'ID & leaf disease screenings'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('guide')}
          className="text-left bg-white border border-[#DCE5DE] rounded-xl p-5 hover:border-[#155E3A]/40 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-[#53685B]">
            {language === 'te' ? 'సంరక్షణ గ్రంథాలయం' : 'Verified Care Library'}
          </p>
          <p className="mt-2 text-3xl font-semibold text-[#112619] font-mono-nums">18</p>
          <p className="mt-1 text-xs text-[#53685B]">
            {language === 'te' ? '7 వర్గాలలో మొక్కల వివరాలు' : 'Species across 7 categories'}
          </p>
        </button>
      </section>

      {/* Quick Access Feature Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[#112619]">
            {language === 'te' ? 'ప్రధాన మాడ్యూల్స్' : 'Core Workspace Modules'}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('guide')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#155E3A] hover:underline cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>{language === 'te' ? 'మొక్కల గైడ్ చూడండి' : 'Browse Plant Care Guide'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {quickModules.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => onNavigate(mod.id)}
                className="group flex items-start gap-4 p-4 bg-white border border-[#DCE5DE] rounded-xl text-left hover:border-[#155E3A]/50 transition-colors cursor-pointer"
              >
                <div className="w-10 h-10 rounded-lg bg-[#EFF5F0] text-[#155E3A] flex items-center justify-center shrink-0 group-hover:bg-[#155E3A] group-hover:text-white transition-colors">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#132A1C] truncate">{mod.title}</h3>
                    <ArrowRight className="w-4 h-4 text-[#7C9083] group-hover:text-[#155E3A] shrink-0 transition-colors" />
                  </div>
                  <p className="mt-1 text-xs text-[#556B5D] leading-relaxed">{mod.subtitle}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Charts Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-[#DCE5DE] rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#112619]">{t.careActivityTitle}</h2>
              <p className="text-xs text-[#5A6E61] mt-0.5">
                {language === 'te'
                  ? 'నీరు పోసినవి మరియు ఆరోగ్య తనిఖీలు'
                  : 'Logged waterings and foliage inspections'}
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-[#5A6E61]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#155E3A]" />
                {language === 'te' ? 'నీరు' : 'Waterings'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#86BC9B]" />
                {language === 'te' ? 'తనిఖీలు' : 'Checks'}
              </span>
            </div>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.careActivityByDay} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8EFEA" vertical={false} />
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#5A6E61', fontSize: 12 }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#5A6E61', fontSize: 12 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#DCE5DE',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="waterings" name="Waterings" fill="#155E3A" radius={[4, 4, 0, 0]} />
                <Bar dataKey="checks" name="Care Checks" fill="#86BC9B" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-[#DCE5DE] rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#112619]">{t.healthBreakdownTitle}</h2>
            <p className="text-xs text-[#5A6E61] mt-0.5">
              {language === 'te'
                ? 'మీ సేవ్ చేసిన మొక్కల ప్రస్తుత పరిస్థితి'
                : 'Status distribution across your saved collection'}
            </p>
          </div>

          {analytics.healthBreakdown.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#5A6E61]">
              {language === 'te'
                ? 'చార్ట్ చూడటానికి మీ మొదటి మొక్కను జోడించండి.'
                : 'Add your first plant in My Plants to track health trends.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-4 my-2">
              <div className="h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analytics.healthBreakdown}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={44}
                      outerRadius={70}
                      paddingAngle={3}
                    >
                      {analytics.healthBreakdown.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#DCE5DE',
                        borderRadius: '10px',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2.5">
                {analytics.healthBreakdown.map((item) => (
                  <div key={item.name} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-[#233D2D]">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      {item.name}
                    </span>
                    <span className="font-mono-nums font-semibold text-[#112619]">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="pt-3 border-t border-[#EBF0EC] flex items-center justify-between text-xs text-[#5A6E61]">
            <span>{plants.length} {language === 'te' ? 'మొత్తం మొక్కలు' : 'plants monitored'}</span>
            <button
              type="button"
              onClick={() => onNavigate('my-plants')}
              className="font-medium text-[#155E3A] hover:underline cursor-pointer"
            >
              {language === 'te' ? 'నా మొక్కలు చూడండి' : 'Manage collection'}
            </button>
          </div>
        </div>
      </section>

      {/* Bottom Split: Pending Reminders + Recent Analyses */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-[#DCE5DE] rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-[#112619]">{t.upcomingTasks}</h2>
            <button
              type="button"
              onClick={() => onNavigate('reminders')}
              className="text-xs font-medium text-[#155E3A] hover:underline cursor-pointer"
            >
              {t.viewAll}
            </button>
          </div>

          {pendingList.length === 0 ? (
            <div className="py-8 text-center">
              <Bell className="w-7 h-7 text-[#9AB0A1] mx-auto mb-2" />
              <p className="text-sm text-[#5A6E61]">
                {language === 'te'
                  ? 'పెండింగ్ రిమైండర్లు లేవు. కొత్త రిమైండర్ జోడించండి.'
                  : 'No pending reminders right now.'}
              </p>
              <button
                type="button"
                onClick={() => onNavigate('reminders')}
                className="mt-3 px-4 py-2 rounded-lg bg-[#EFF5F0] text-[#155E3A] text-xs font-medium hover:bg-[#E2EDE5] cursor-pointer"
              >
                {language === 'te' ? 'రిమైండర్ జోడించండి' : 'Create Reminder'}
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#ECF1ED]">
              {pendingList.map((rem) => {
                const overdue = new Date(rem.due_at).getTime() < Date.now();
                return (
                  <li key={rem.id} className="py-3 flex items-start justify-between gap-3">
                    <label className="flex items-start gap-3 cursor-pointer min-w-0">
                      <input
                        type="checkbox"
                        checked={Boolean(rem.completed)}
                        onChange={() => onToggleReminder(rem)}
                        className="mt-1 h-4 w-4 rounded border-[#B7C9BC] text-[#155E3A] focus:ring-[#155E3A]"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#132A1C] truncate">{rem.title}</p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-[#5A6E61]">
                          <span>{rem.category}</span>
                          {rem.plant_name && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{rem.plant_name}</span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span className={`font-mono-nums ${overdue ? 'text-[#B91C1C] font-medium' : ''}`}>
                            {new Date(rem.due_at).toLocaleString(undefined, {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                      </div>
                    </label>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="lg:col-span-6 bg-white border border-[#DCE5DE] rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-[#112619]">{t.recentAnalysesTitle}</h2>
            <button
              type="button"
              onClick={() => onNavigate('disease')}
              className="text-xs font-medium text-[#155E3A] hover:underline cursor-pointer"
            >
              {language === 'te' ? 'కొత్త పరీక్ష' : 'New screening'}
            </button>
          </div>

          {recentAnalyses.length === 0 ? (
            <div className="py-8 text-center">
              <Sprout className="w-7 h-7 text-[#9AB0A1] mx-auto mb-2" />
              <p className="text-sm text-[#5A6E61] max-w-sm mx-auto">{t.noAnalysesYet}</p>
              <div className="mt-4 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('identify')}
                  className="px-4 py-2 rounded-lg bg-[#155E3A] text-white text-xs font-medium hover:bg-[#104A2D] cursor-pointer"
                >
                  {language === 'te' ? 'మొక్క గుర్తించండి' : 'Identify Plant'}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('disease')}
                  className="px-4 py-2 rounded-lg bg-[#EFF5F0] text-[#155E3A] text-xs font-medium hover:bg-[#E2EDE5] cursor-pointer"
                >
                  {language === 'te' ? 'వ్యాధి పరీక్ష' : 'Screen Disease'}
                </button>
              </div>
            </div>
          ) : (
            <ul className="divide-y divide-[#ECF1ED]">
              {recentAnalyses.map((item) => (
                <li key={item.id} className="py-3 flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-lg overflow-hidden border border-[#DCE5DE] shrink-0">
                    <BotanicalImage src={item.image_url} alt={item.summary} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-[#132A1C] truncate">{item.summary}</p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-[#5A6E61]">
                      <span>
                        {item.analysis_type === 'identification' ? 'Identification' : 'Disease Screening'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Confidence: {item.confidence_level}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-nums">
                        {new Date(item.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Saved Plants Preview Strip */}
      {plants.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[#112619]">
              {language === 'te' ? 'మీ మొక్కల సేకరణ' : 'Your Active Collection'}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('my-plants')}
              className="text-xs font-medium text-[#155E3A] hover:underline cursor-pointer"
            >
              {t.viewAll}
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {plants.slice(0, 3).map((plant) => (
              <div
                key={plant.id}
                onClick={() => onNavigate('my-plants')}
                className="bg-white border border-[#DCE5DE] rounded-xl overflow-hidden hover:border-[#155E3A]/50 transition-colors cursor-pointer"
              >
                <div className="aspect-[4/3] bg-[#EAF2EC] overflow-hidden">
                  <BotanicalImage
                    src={plant.image_url}
                    alt={plant.name}
                    fallbackLabel={plant.name}
                  />
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#112619] truncate">{plant.name}</h3>
                    <Leaf className="w-4 h-4 text-[#155E3A] shrink-0" />
                  </div>
                  <p className="text-xs text-[#5A6E61] mt-1">
                    {plant.category} · {plant.health_status} · Every {plant.watering_frequency_days}d
                  </p>
                  <p className="text-xs text-[#4A5E51] mt-2 line-clamp-1">{plant.soil_moisture_note}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
