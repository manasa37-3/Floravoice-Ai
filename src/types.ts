export type Language = 'en' | 'te';

export type NavSection =
  | 'dashboard'
  | 'chat'
  | 'voice'
  | 'identify'
  | 'disease'
  | 'doctor'
  | 'guide'
  | 'watering'
  | 'fertilizer'
  | 'my-plants'
  | 'reminders'
  | 'growth'
  | 'settings';

export type PlantCategory =
  | 'Indoor'
  | 'Outdoor'
  | 'Flowering'
  | 'Medicinal'
  | 'Vegetable'
  | 'Fruit'
  | 'Agricultural Crop';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  preferred_language: Language;
  created_at: string;
}

export interface ChatSession {
  id: number;
  user_id: number;
  title: string;
  language: Language;
  message_count: number;
  last_message_preview: string;
  created_at: string;
  updated_at: string;
}

export interface ChatMessage {
  id: number;
  session_id: number;
  user_id: number;
  role: 'user' | 'assistant';
  content: string;
  language: Language;
  image_url: string | null;
  metadata_json: string | null;
  created_at: string;
}

export interface UserProfile {
  id: number;
  name: string;
  preferred_language: Language;
  location_climate: string;
  voice_auto_speak: number;
  tts_engine: 'gemini' | 'browser';
  created_at: string;
  updated_at: string;
}

export interface PlantRecord {
  id: number;
  name: string;
  scientific_name: string;
  category: string;
  image_url: string;
  location_type: string;
  sunlight: string;
  soil_type: string;
  watering_frequency_days: number;
  last_watered_at: string | null;
  next_watering_at: string | null;
  soil_moisture_note: string;
  health_status: 'Healthy' | 'Needs Attention' | 'Under Screening' | 'Recovering';
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface CareLog {
  id: number;
  plant_id: number;
  plant_name?: string;
  action_type: string;
  notes: string;
  soil_moisture: string;
  amount_ml: number | null;
  performed_at: string;
}

export interface PlantIdentificationResult {
  isUnclear: boolean;
  clarificationRequest?: string;
  commonName: string;
  teluguName: string;
  scientificName: string;
  category: string;
  confidenceLevel: 'High' | 'Moderate' | 'Low / Uncertain';
  confidenceExplanation: string;
  visibleCharacteristics: string[];
  growingRequirements: string;
  sunlight: string;
  wateringGuidance: string;
  soilRequirements: string;
  suitableEnvironment: string;
  careSummarySpeech: string;
}

export interface DiseaseScreeningResult {
  isUnclear: boolean;
  clarificationRequest?: string;
  disclaimer: string;
  plantIdentified: string;
  possibleCondition: string;
  confidenceLevel: 'High' | 'Moderate' | 'Low / Uncertain';
  severity: 'Low' | 'Moderate' | 'High' | 'Uncertain';
  visibleSymptoms: string[];
  possibleCauses: string[];
  explanation: string;
  suggestedNextSteps: string[];
  preventiveMeasures: string[];
  safeCareRecommendations: string[];
  followUpQuestions: string[];
  spokenSummary: string;
}

export interface PlantAnalysisRecord {
  id: number;
  plant_id: number | null;
  plant_name?: string | null;
  analysis_type: 'identification' | 'disease';
  image_url: string;
  language: Language;
  result_json: string;
  result?: PlantIdentificationResult | DiseaseScreeningResult;
  confidence_level: string;
  summary: string;
  created_at: string;
}

export interface ReminderRecord {
  id: number;
  plant_id: number | null;
  plant_name?: string | null;
  title: string;
  category: 'Watering' | 'Fertilizing' | 'Leaf Health' | 'Cleaning' | 'Pest Inspection' | 'General';
  due_at: string;
  completed: number;
  completed_at: string | null;
  notes: string;
  created_at: string;
}

export interface SuggestedReminder {
  title: string;
  category: ReminderRecord['category'];
  dueAt: string;
  notes: string;
}

export interface ConversationMessage {
  id: number;
  channel: 'voice' | 'doctor';
  role: 'user' | 'assistant';
  content: string;
  language: Language;
  image_url: string | null;
  metadata_json: string | null;
  created_at: string;
}

export interface GrowthComparisonResult {
  visibleGrowthChanges: string[];
  leafChanges: string[];
  colorChanges: string[];
  generalCondition: string;
  careAdjustments: string[];
  scientificNote: string;
  overallTrend: 'Improving' | 'Stable' | 'Declining' | 'Uncertain';
  spokenSummary: string;
}

export interface GrowthEntry {
  id: number;
  plant_id: number;
  plant_name?: string;
  image_url: string;
  captured_at: string;
  notes: string;
  height_cm: number | null;
  leaf_count: number | null;
  visual_condition: string;
  comparison_json: string | null;
  comparison?: GrowthComparisonResult | null;
  created_at: string;
}

export interface GuidePlant {
  id: string;
  commonName: string;
  teluguName: string;
  scientificName: string;
  category: PlantCategory;
  description: string;
  descriptionTe: string;
  watering: string;
  wateringFrequencyDays: number;
  sunlight: string;
  soilType: string;
  fertilizer: string;
  fertilizerStages: {
    seedling: string;
    vegetative: string;
    floweringFruiting: string;
  };
  temperature: string;
  commonDiseases: string[];
  maintenanceTips: string[];
  organicRemedies: string[];
}

export interface WateringAdviceResult {
  recommendedFrequencyDays: number;
  waterAmountGuidance: string;
  soilCheckMethod: string;
  climateAdjustment: string;
  overwateringSigns: string[];
  underwateringSigns: string[];
  nextAction: string;
  spokenSummary: string;
}

export interface FertilizerAdviceResult {
  plantSummary: string;
  organicOptions: string[];
  compostGuidance: string;
  nutrientDeficiencyNotes: string[];
  applicationGuidance: string;
  growthStagePlan: string;
  safetyCaution: string;
  spokenSummary: string;
}

export interface DashboardAnalytics {
  totalPlants: number;
  pendingReminders: number;
  overdueReminders: number;
  totalAnalyses: number;
  healthyPlants: number;
  careActivityByDay: { day: string; waterings: number; checks: number }[];
  healthBreakdown: { name: string; value: number; color: string }[];
  categoryBreakdown: { category: string; count: number }[];
}

export interface BootstrapPayload {
  profile: UserProfile;
  plants: PlantRecord[];
  reminders: ReminderRecord[];
  analyses: PlantAnalysisRecord[];
  careLogs: CareLog[];
  growthEntries: GrowthEntry[];
  analytics: DashboardAnalytics;
  guideCount: number;
  apiReady: boolean;
}
