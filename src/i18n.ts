import type { Language, NavSection } from './types';

export interface NavItemConfig {
  id: NavSection;
  group: 'core' | 'care' | 'collection';
  en: string;
  te: string;
  shortDescEn: string;
  shortDescTe: string;
}

export const NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'dashboard',
    group: 'core',
    en: 'Home Dashboard',
    te: 'హోమ్ డాష్‌బోర్డ్',
    shortDescEn: 'Garden overview, reminders & analytics',
    shortDescTe: 'తోట వివరాలు, రిమైండర్లు మరియు విశ్లేషణలు',
  },
  {
    id: 'chat',
    group: 'core',
    en: 'AI Chat & History',
    te: 'ఏఐ చాట్ & చరిత్ర',
    shortDescEn: 'Multi-session plant chat with saved history',
    shortDescTe: 'సేవ్ చేసిన చరిత్రతో తెలుగు/ఇంగ్లీష్ ఏఐ చాట్',
  },
  {
    id: 'voice',
    group: 'core',
    en: 'Voice Assistant',
    te: 'వాయిస్ అసిస్టెంట్',
    shortDescEn: 'Speak naturally in Telugu or English',
    shortDescTe: 'తెలుగు లేదా ఇంగ్లీష్‌లో మాట్లాడండి',
  },
  {
    id: 'identify',
    group: 'core',
    en: 'Plant Identification',
    te: 'మొక్క గుర్తింపు',
    shortDescEn: 'Identify species & care needs from photos',
    shortDescTe: 'ఫోటో ద్వారా మొక్క పేరు మరియు వివరాలు',
  },
  {
    id: 'disease',
    group: 'core',
    en: 'Disease Detection',
    te: 'వ్యాధి నిర్ధారణ',
    shortDescEn: 'Screen leaf symptoms with safe guidance',
    shortDescTe: 'ఆకుల లక్షణాల ద్వారా వ్యాధి పరీక్ష',
  },
  {
    id: 'doctor',
    group: 'care',
    en: 'Plant Doctor',
    te: 'ప్లాంట్ డాక్టర్',
    shortDescEn: 'Context-aware diagnostic consultation',
    shortDescTe: 'మొక్కల సమస్యలకు నిపుణుల సలహా',
  },
  {
    id: 'guide',
    group: 'care',
    en: 'Plant Care Guide',
    te: 'మొక్కల సంరక్షణ గైడ్',
    shortDescEn: 'Verified library of 18+ plant species',
    shortDescTe: '18+ మొక్కల పూర్తి సంరక్షణ సమాచారం',
  },
  {
    id: 'watering',
    group: 'care',
    en: 'Watering Assistant',
    te: 'నీటిపారుదల సహాయకుడు',
    shortDescEn: 'Species & climate tailored schedules',
    shortDescTe: 'మొక్క మరియు వాతావరణానికి తగిన నీటి ప్రణాళిక',
  },
  {
    id: 'fertilizer',
    group: 'care',
    en: 'Fertilizer Guide',
    te: 'ఎరువుల మార్గదర్శి',
    shortDescEn: 'Organic compost & stage-based nutrition',
    shortDescTe: 'సేంద్రీయ ఎరువులు మరియు పోషకాల సూచనలు',
  },
  {
    id: 'my-plants',
    group: 'collection',
    en: 'My Plants',
    te: 'నా మొక్కలు',
    shortDescEn: 'Personal collection & care history',
    shortDescTe: 'మీ వ్యక్తిగత మొక్కల సేకరణ',
  },
  {
    id: 'reminders',
    group: 'collection',
    en: 'Reminders',
    te: 'రిమైండర్లు',
    shortDescEn: 'Persistent watering & inspection tasks',
    shortDescTe: 'నీరు, ఎరువులు మరియు ఆరోగ్య రిమైండర్లు',
  },
  {
    id: 'growth',
    group: 'collection',
    en: 'Growth Monitoring',
    te: 'పెరుగుదల పర్యవేక్షణ',
    shortDescEn: 'Compare plant photos across dates',
    shortDescTe: 'వేర్వేరు తేదీల ఫోటోలను పోల్చి చూడండి',
  },
  {
    id: 'settings',
    group: 'collection',
    en: 'Settings',
    te: 'సెట్టింగ్‌లు',
    shortDescEn: 'Language, voice, privacy & test suite',
    shortDescTe: 'భాష, వాయిస్, గోప్యత మరియు పరీక్ష విధానం',
  },
];

export const UI_TEXT = {
  en: {
    brand: 'PlantCare AI',
    groupCore: 'Intelligence',
    groupCare: 'Horticulture',
    groupCollection: 'My Garden',
    quickVoice: 'Ask by Voice',
    welcomeTitle: 'Cultivate healthier plants with natural voice and vision guidance',
    welcomeSubtitle:
      'Speak in English or Telugu, photograph a leaf for cautious health screening, and track watering, nutrition, and growth in one persistent botanical workspace.',
    startVoice: 'Start Voice Assistant',
    uploadPlantPhoto: 'Analyze Plant Photo',
    totalPlants: 'Saved Plants',
    pendingReminders: 'Pending Reminders',
    analysesLogged: 'AI Analyses',
    healthyPlants: 'Healthy Plants',
    careActivityTitle: '7-Day Care Activity',
    healthBreakdownTitle: 'Collection Health Overview',
    recentAnalysesTitle: 'Recent Plant Analyses',
    noAnalysesYet: 'No plant identifications or leaf screenings yet. Upload a photograph to begin.',
    upcomingTasks: 'Upcoming Care Reminders',
    viewAll: 'View all',
    speakResponse: 'Speak',
    stopSpeaking: 'Stop',
    clearChat: 'Clear history',
    send: 'Send',
    saveReminder: 'Save Reminder',
    reminderSaved: 'Saved to Reminders',
  },
  te: {
    brand: 'PlantCare AI',
    groupCore: 'ఏఐ విశ్లేషణ',
    groupCare: 'మొక్కల సంరక్షణ',
    groupCollection: 'నా తోట',
    quickVoice: 'మాట్లాడి అడగండి',
    welcomeTitle: 'వాయిస్ మరియు ఫోటో విశ్లేషణతో మీ మొక్కలను ఆరోగ్యంగా పెంచండి',
    welcomeSubtitle:
      'తెలుగు లేదా ఇంగ్లీష్‌లో మాట్లాడండి, ఆకుల ఫోటో తీసి వ్యాధి లక్షణాలను తనిఖీ చేయండి, మరియు నీరు, ఎరువులు, పెరుగుదలను ఒకే చోట నిర్వహించండి.',
    startVoice: 'వాయిస్ అసిస్టెంట్ ప్రారంభించండి',
    uploadPlantPhoto: 'మొక్క ఫోటో విశ్లేషించండి',
    totalPlants: 'సేవ్ చేసిన మొక్కలు',
    pendingReminders: 'పెండింగ్ రిమైండర్లు',
    analysesLogged: 'ఏఐ విశ్లేషణలు',
    healthyPlants: 'ఆరోగ్యకర మొక్కలు',
    careActivityTitle: '7 రోజుల సంరక్షణ కార్యకలాపాలు',
    healthBreakdownTitle: 'మొక్కల ఆరోగ్య స్థితి',
    recentAnalysesTitle: 'ఇటీవలి మొక్క విశ్లేషణలు',
    noAnalysesYet: 'ఇంకా మొక్క గుర్తింపు లేదా వ్యాధి పరీక్షలు లేవు. ప్రారంభించడానికి ఫోటో అప్‌లోడ్ చేయండి.',
    upcomingTasks: 'రాబోయే సంరక్షణ రిమైండర్లు',
    viewAll: 'అన్నీ చూడండి',
    speakResponse: 'వినండి',
    stopSpeaking: 'ఆపండి',
    clearChat: 'చరిత్ర క్లియర్ చేయి',
    send: 'పంపండి',
    saveReminder: 'రిమైండర్ సేవ్ చేయి',
    reminderSaved: 'రిమైండర్ సేవ్ అయింది',
  },
} as const;

export function getNavLabel(id: NavSection, lang: Language): string {
  const found = NAV_ITEMS.find((i) => i.id === id);
  if (!found) return id;
  return lang === 'te' ? found.te : found.en;
}
