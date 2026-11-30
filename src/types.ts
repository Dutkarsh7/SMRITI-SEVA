export type Language = 'en' | 'hi' | 'hg';
export type UserRole = 'elderly' | 'caregiver' | 'companion';
export type TextScale = 'normal' | 'large' | 'xlarge';
export type ThemeMode = 'light' | 'dark';

export type BotState =
  | 'idle'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'reassure'
  | 'offline'
  | 'paused'
  | 'error';

export type BotPose =
  | 'idle'
  | 'wave'
  | 'call'
  | 'medicine'
  | 'walk'
  | 'home'
  | 'game'
  | 'happy'
  | 'heart'
  | 'listening'
  | 'speaking'
  | 'memory'
  | 'reminder'
  | 'reassure'
  | 'photos'
  | 'sleep'
  | 'help'
  | 'paused'
  | 'error';

export type ConversationPhase =
  | 'IDLE'
  | 'LISTENING'
  | 'PROCESSING'
  | 'SPEAKING'
  | 'RESPONDING'
  | 'WAITING_FOR_REPLY'
  | 'CLARIFYING'
  | 'REMINDER_PENDING'
  | 'PAUSED'
  | 'ESCALATING'
  | 'ERROR';

export type RoutineCategory =
  | 'medication'
  | 'meals'
  | 'water'
  | 'sleep'
  | 'exercise'
  | 'appointment'
  | 'personal_care';

export type RoutineStatus = 'upcoming' | 'due' | 'snoozed' | 'completed' | 'missed';

export interface RoutineItem {
  id: string;
  title: string;
  titleHi: string;
  titleHg?: string;
  category: RoutineCategory;
  time: string;
  time24: string;
  instructions: string;
  instructionsHi: string;
  status: RoutineStatus;
  completedAt?: string;
  confirmedBy?: 'elderly' | 'caregiver';
  notifyCaregiverOnMiss: boolean;
}

export interface EmergencyContact {
  id: string;
  name: string;
  relationship: string;
  relationshipHi: string;
  roleKey?: 'daughter' | 'son' | 'other';
  phone: string;
  isPrimary: boolean;
  avatarColor: string;
}

export interface FamiliarPerson {
  id: string;
  name: string;
  relationship: string;
  relationshipHi: string;
  description: string;
  descriptionHi: string;
  voiceGreeting: string;
  voiceGreetingHi: string;
  avatarType: 'daughter' | 'son' | 'grandson' | 'spouse' | 'friend' | 'doctor';
  photoUrl?: string;
  lastSpoken?: string;
}

export type MemoryCategory =
  | 'family_photos'
  | 'voice_messages'
  | 'life_stories'
  | 'familiar_places'
  | 'favorite_songs'
  | 'milestones';

export interface MemoryItem {
  id: string;
  title: string;
  titleHi: string;
  category: MemoryCategory;
  dateLabel: string;
  place?: string;
  peopleNames: string[];
  relationships: string;
  relationshipsHi: string;
  relationKey?: string;
  verified?: boolean;
  consent?: boolean;
  fav?: boolean;
  visibility?: 'all' | 'family';
  story: string;
  storyHi: string;
  userStoryNote?: string;
  audioCaption: string;
  audioCaptionHi: string;
  illustrationKey: 'mango_orchard' | 'wedding' | 'tea_garden' | 'music_vinyl' | 'family_picnic' | 'diwali' | 'temple' | 'custom';
  photoUrl?: string;
  recordedAudioDataUrl?: string;
  melodyId?: string;
  addedBy: string;
}

export type GameId =
  | 'memory_match'
  | 'find_object'
  | 'routine_sequence'
  | 'odd_one_out'
  | 'familiar_faces'
  | 'music_memories'
  | 'story_recall';

export interface GameProgress {
  gameId: GameId;
  level: number;
  sessionsPlayed: number;
  hintsUsedTotal: number;
  lastPlayed?: string;
  recentSuccessStreak: number;
}

export interface EngagementDay {
  day: string;
  dayHi: string;
  routinesCompleted: number;
  routinesTotal: number;
  gameSessions: number;
  voiceChats: number;
  memoriesViewed: number;
  hintsUsed: number;
}

export interface PersonalFacts {
  preferredName: string;
  age: string;
  birthday: string;
  homeDescription: string;
  language: string;
  spouse: string;
  food: string;
  song: string;
  hobby: string;
  medicine: string;
  appointment: string;
  water: string;
  glasses: string;
}

export interface FactMeta {
  by: string;
  at: number;
}

export interface CheckInLogEntry {
  id: string;
  label: string;
  labelHi: string;
  status: 'delivered' | 'acknowledged' | 'completed' | 'snoozed' | 'declined' | 'noResponse';
  attempts: number;
  timestamp: string;
}

export interface ProactiveSettings {
  consentDecided: boolean;
  consent: {
    voice: boolean;
    proactive: boolean;
    history: boolean;
    notify: boolean;
  };
  paused: boolean;
  quietStart: string;
  quietEnd: string;
  repeatMinutes: number;
  maxAttempts: number;
  speed: 'slow' | 'normal';
  items: Record<string, { on: boolean; time: string }>;
  todayLog: CheckInLogEntry[];
}

export interface SaathiDeviceState {
  paired: boolean;
  connected: boolean;
  pairingCode: string | null;
  pairingExpiresAt: number | null;
  deviceName: string;
  batteryLevel: number;
  voiceStatus: 'ready' | 'listening' | 'speaking' | 'muted';
  ledBrightness: number;
  speakerVolume: number;
  voiceSpeed: 'slow' | 'normal';
  sosHoldMode: 'confirm' | 'immediate';
  portableDetached: boolean;
  locationMode: 'simulated_home' | 'unavailable' | 'unverified';
  lastKnownLocation: string;
  lastKnownLocationHi: string;
  lastLocationUpdated: string;
}

export interface EmergencyHelpTicket {
  id: string;
  status: 'open' | 'acknowledged' | 'resolved' | 'cancelled';
  source: UserRole;
  contactName: string;
  createdAt: string;
}

export interface CaregiverAlert {
  id: string;
  type: 'routine_missed' | 'routine_completed' | 'sos_triggered' | 'outdoor_help' | 'device_battery';
  title: string;
  titleHi: string;
  detail: string;
  detailHi: string;
  timestamp: string;
  read: boolean;
}

export interface AccessibilitySettings {
  textScale: TextScale;
  theme: ThemeMode;
  highContrast: boolean;
  reducedMotion: boolean;
  autoReadAloud: boolean;
  simpleLanguage: boolean;
  voiceNavigation: boolean;
}

export interface ElderlyProfile {
  fullName: string;
  preferredName: string;
  preferredNameHi: string;
  age: number;
  relationshipLabel: string;
  homeAddress: string;
  homeAddressHi: string;
  landmarks: string;
  landmarksHi: string;
  interests: string[];
  interestsHi: string[];
  familiarLocations: string[];
  favoriteActivities: string[];
  photoUrl?: string;
}

export interface CaregiverSettings {
  caregiverName: string;
  relationshipToUser: string;
  notifyOnMissedRoutine: boolean;
  notifyOnMedicationConfirm: boolean;
  notifyOnSos: boolean;
  allowVoiceAutoGuidance: boolean;
  immediateSosWithoutConfirm: boolean;
}

export interface ChatHistorySession {
  id: string;
  at: string;
  messages: { id: string; from: 'user' | 'smriti'; text: string }[];
}

export interface AppState {
  hasCompletedOnboarding: boolean;
  role: UserRole;
  language: Language;
  elderlyProfile: ElderlyProfile;
  personalFacts: PersonalFacts;
  factMeta: Partial<Record<keyof PersonalFacts, FactMeta>>;
  proactive: ProactiveSettings;
  caregiverSettings: CaregiverSettings;
  accessibility: AccessibilitySettings;
  routines: RoutineItem[];
  memories: MemoryItem[];
  familiarPeople: FamiliarPerson[];
  emergencyContacts: EmergencyContact[];
  gameProgress: Record<GameId, GameProgress>;
  engagementHistory: EngagementDay[];
  saathiDevice: SaathiDeviceState;
  activeHelp: EmergencyHelpTicket | null;
  alerts: CaregiverAlert[];
  liveMessages: { id: string; from: 'user' | 'smriti'; text: string }[];
  chatHistory: ChatHistorySession[];
  activeReminderModalId: string | null;
}
