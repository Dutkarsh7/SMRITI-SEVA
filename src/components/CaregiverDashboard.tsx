import React, { useEffect, useRef, useState } from 'react';
import {
  LayoutDashboard,
  Clock,
  Heart,
  BarChart3,
  Bluetooth,
  UserCog,
  Bell,
  Plus,
  Trash2,
  CheckCircle2,
  ShieldCheck,
  Phone,
  Upload,
  Sparkles,
  Menu,
  X,
  Volume2,
  FileText,
  Mic,
  Square,
} from 'lucide-react';
import {
  AppState,
  CaregiverSettings,
  ElderlyProfile,
  EmergencyContact,
  MemoryCategory,
  MemoryItem,
  PersonalFacts,
  ProactiveSettings,
  RoutineCategory,
  RoutineItem,
  SaathiDeviceState,
} from '../types';
import { FACT_DEFINITIONS } from '../data/demoData';
import { MemoryIllustration, PersonAvatar, SmritiLogoMark } from './Illustrations';
import { ConnectAndSaathiView } from './ConnectAndCompanion';
import {
  isMediaRecorderSupported,
  pickBestAudioMimeType,
  playCaregiverAlertBeep,
  releaseMediaStream,
} from '../utils/speech';
import { tr } from '../i18n/translations';

type CaregiverTab = 'overview' | 'routines' | 'memories' | 'facts' | 'trends' | 'device' | 'profile' | 'alerts';

interface Props {
  state: AppState;
  onSwitchToElderly: () => void;
  onAddRoutine: (item: RoutineItem) => void;
  onDeleteRoutine: (id: string) => void;
  onCaregiverCompleteRoutine: (id: string) => void;
  onAddMemory: (item: MemoryItem) => void;
  onDeleteMemory: (id: string) => void;
  onSavePersonalFacts: (facts: PersonalFacts, changedKeys: (keyof PersonalFacts)[]) => void;
  onSaveProactive: (patch: Partial<ProactiveSettings>) => void;
  onUpdateProfile: (patch: Partial<ElderlyProfile>) => void;
  onUpdateCaregiverSettings: (patch: Partial<CaregiverSettings>) => void;
  onAddContact: (c: EmergencyContact) => void;
  onDeleteContact: (id: string) => void;
  onUpdateDevice: (patch: Partial<SaathiDeviceState>) => void;
  onMarkAlertsRead: () => void;
  onUpdateHelpStatus: (status: 'acknowledged' | 'resolved') => void;
  onOpenSos: () => void;
  onLogOutdoorHelp: () => void;
}

export const CaregiverDashboard: React.FC<Props> = ({
  state,
  onSwitchToElderly,
  onAddRoutine,
  onDeleteRoutine,
  onCaregiverCompleteRoutine,
  onAddMemory,
  onDeleteMemory,
  onSavePersonalFacts,
  onSaveProactive,
  onUpdateProfile,
  onUpdateCaregiverSettings,
  onAddContact,
  onDeleteContact,
  onUpdateDevice,
  onMarkAlertsRead,
  onUpdateHelpStatus,
  onOpenSos,
  onLogOutdoorHelp,
}) => {
  const lang = state.language;
  const hi = lang === 'hi';
  const T = (en: string, h: string, hg: string) => tr(lang, en, h, hg);

  const [tab, setTab] = useState<CaregiverTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);

  // Add Routine form state
  const [newRTitle, setNewRTitle] = useState('');
  const [newRCat, setNewRCat] = useState<RoutineCategory>('medication');
  const [newRTime, setNewRTime] = useState('04:00 PM');
  const [newRInstr, setNewRInstr] = useState('');

  // Add Memory form state
  const [newMTitle, setNewMTitle] = useState('');
  const [newMCat, setNewMCat] = useState<MemoryCategory>('family_photos');
  const [newMRel, setNewMRel] = useState('');
  const [newMPeople, setNewMPeople] = useState('');
  const [newMPlace, setNewMPlace] = useState('');
  const [newMStory, setNewMStory] = useState('');
  const [newMPhoto, setNewMPhoto] = useState<string | undefined>(undefined);
  const [newMAudio, setNewMAudio] = useState<string | undefined>(undefined);
  const [voiceNoteError, setVoiceNoteError] = useState<string>('');
  const [recordingVoiceNote, setRecordingVoiceNote] = useState(false);
  const voiceNoteRecRef = useRef<MediaRecorder | null>(null);
  const voiceNoteStreamRef = useRef<MediaStream | null>(null);
  const voiceNoteChunksRef = useRef<Blob[]>([]);
  const [newMVerified, setNewMVerified] = useState(true);
  const [newMConsent, setNewMConsent] = useState(true);
  const [newMVisibility, setNewMVisibility] = useState<'all' | 'family'>('all');

  useEffect(() => {
    return () => {
      try {
        if (voiceNoteRecRef.current && voiceNoteRecRef.current.state !== 'inactive') {
          voiceNoteRecRef.current.stop();
        }
      } catch {
        // ignore
      }
      releaseMediaStream(voiceNoteStreamRef.current);
      voiceNoteStreamRef.current = null;
    };
  }, []);

  // Facts draft
  const [factsDraft, setFactsDraft] = useState<PersonalFacts>(state.personalFacts);

  useEffect(() => {
    setFactsDraft(state.personalFacts);
  }, [state.personalFacts]);

  // Add Contact form
  const [newCName, setNewCName] = useState('');
  const [newCRel, setNewCRel] = useState('');
  const [newCPhone, setNewCPhone] = useState('');

  const unreadAlerts = state.alerts.filter((a) => !a.read).length;
  const completedRoutines = state.routines.filter((r) => r.status === 'completed').length;
  const totalSessions = Object.values(state.gameProgress).reduce((acc, g) => acc + g.sessionsPlayed, 0);

  const navItems: {
    id: CaregiverTab;
    label: string;
    labelHi: string;
    icon: React.FC<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'overview', label: 'Overview', labelHi: 'सारांश', icon: LayoutDashboard },
    { id: 'routines', label: 'Routines & Meds', labelHi: 'दिनचर्या और दवाई', icon: Clock },
    { id: 'memories', label: 'Memory Box', labelHi: 'यादों का बक्सा', icon: Heart },
    { id: 'facts', label: 'Personal Facts', labelHi: 'निजी जानकारी', icon: FileText },
    { id: 'trends', label: 'Engagement Trends', labelHi: 'सहभागिता रुझान', icon: BarChart3 },
    { id: 'device', label: 'Smriti Saathi', labelHi: 'स्मृति साथी', icon: Bluetooth },
    { id: 'profile', label: 'Profile & Contacts', labelHi: 'प्रोफ़ाइल और संपर्क', icon: UserCog },
    { id: 'alerts', label: 'Alerts & Check-ins', labelHi: 'अलर्ट और सेटिंग्स', icon: Bell, badge: unreadAlerts },
  ];

  const handleCreateRoutine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRTitle.trim()) return;
    onAddRoutine({
      id: `r-${Date.now()}`,
      title: newRTitle.trim(),
      titleHi: newRTitle.trim(),
      category: newRCat,
      time: newRTime.trim() || '04:00 PM',
      time24: '16:00',
      instructions: newRInstr.trim() || 'Gentle reminder added by family.',
      instructionsHi: newRInstr.trim() || 'परिवार द्वारा जोड़ा गया सरल निर्देश।',
      status: 'upcoming',
      notifyCaregiverOnMiss: true,
    });
    setNewRTitle('');
    setNewRInstr('');
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setNewMPhoto(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setVoiceNoteError('');
    if (file.size > 1_500_000) {
      setVoiceNoteError('Please choose an audio clip under 1.5 MB so it saves reliably in local storage.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setNewMAudio(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleFamilyVoiceRecorder = async () => {
    setVoiceNoteError('');
    if (recordingVoiceNote && voiceNoteRecRef.current) {
      try {
        voiceNoteRecRef.current.stop();
      } catch {
        setRecordingVoiceNote(false);
        releaseMediaStream(voiceNoteStreamRef.current);
        voiceNoteStreamRef.current = null;
      }
      return;
    }

    if (!isMediaRecorderSupported()) {
      setVoiceNoteError('Voice recording is unavailable in this browser. Upload an audio file instead.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      voiceNoteStreamRef.current = stream;
      voiceNoteChunksRef.current = [];
      const mimeType = pickBestAudioMimeType();
      const rec = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      voiceNoteRecRef.current = rec;

      rec.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          voiceNoteChunksRef.current.push(ev.data);
        }
      };

      rec.onstop = () => {
        setRecordingVoiceNote(false);
        releaseMediaStream(stream);
        voiceNoteStreamRef.current = null;
        voiceNoteRecRef.current = null;
        if (!voiceNoteChunksRef.current.length) return;
        const blob = new Blob(voiceNoteChunksRef.current, { type: rec.mimeType || mimeType || 'audio/webm' });
        if (blob.size > 1_500_000) {
          setVoiceNoteError('Recording exceeded 1.5 MB local storage limit. Please record a shorter message.');
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            setNewMAudio(reader.result);
            setNewMCat('voice_messages');
          }
        };
        reader.readAsDataURL(blob);
      };

      rec.start(250);
      setRecordingVoiceNote(true);
    } catch {
      setVoiceNoteError('Microphone access denied or unavailable. You can still upload an audio file.');
    }
  };

  const handleCreateMemory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMTitle.trim() || !newMStory.trim() || !newMConsent) return;
    onAddMemory({
      id: `m-${Date.now()}`,
      title: newMTitle.trim(),
      titleHi: newMTitle.trim(),
      category: newMCat,
      dateLabel: 'Added Today',
      place: newMPlace.trim() || 'Family Home',
      peopleNames: newMPeople
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean),
      relationships: newMRel.trim() || 'From Family',
      relationshipsHi: newMRel.trim() || 'परिवार की ओर से',
      verified: newMVerified,
      consent: newMConsent,
      visibility: newMVisibility,
      fav: false,
      story: newMStory.trim(),
      storyHi: newMStory.trim(),
      audioCaption: `Added by ${state.caregiverSettings.caregiverName}`,
      audioCaptionHi: `${state.caregiverSettings.caregiverName} द्वारा जोड़ा गया`,
      illustrationKey: newMCat === 'favorite_songs' || newMCat === 'voice_messages' ? 'music_vinyl' : 'family_picnic',
      photoUrl: newMPhoto,
      recordedAudioDataUrl: newMAudio,
      addedBy: state.caregiverSettings.caregiverName,
    });
    setNewMTitle('');
    setNewMRel('');
    setNewMPeople('');
    setNewMPlace('');
    setNewMStory('');
    setNewMPhoto(undefined);
    setNewMAudio(undefined);
    setVoiceNoteError('');
  };

  const activeHelp = state.activeHelp && ['open', 'acknowledged'].includes(state.activeHelp.status) ? state.activeHelp : null;

  return (
    <div className="min-h-screen bg-[var(--bg)] flex flex-col lg:flex-row">
      {/* Mobile Header */}
      <div className="lg:hidden bg-[var(--card)] border-b-2 border-[var(--soft)] px-4 py-3 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-2.5">
          <SmritiLogoMark className="w-9 h-9" />
          <div>
            <p className="font-extrabold leading-tight">{T('Caregiver Screen', 'देखभालकर्ता केंद्र', 'Caregiver Screen')}</p>
            <p className="text-xs opacity-75">{state.elderlyProfile.preferredName}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={onSwitchToElderly} className="px-3 py-1.5 rounded-full bg-[var(--main)] text-[var(--onmain)] text-xs font-bold">
            {T('Primary App', 'मुख्य ऐप', 'Main App')}
          </button>
          <button
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="p-2 rounded-xl border border-[var(--soft)]"
            aria-label="Toggle navigation"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Sidebar */}
      <aside
        className={`${
          mobileMenuOpen ? 'block' : 'hidden'
        } lg:block w-full lg:w-72 bg-[var(--card)] border-r-2 border-[var(--soft)] p-5 shrink-0 lg:min-h-screen flex flex-col justify-between`}
      >
        <div>
          <div className="hidden lg:flex items-center gap-3 mb-5">
            <SmritiLogoMark className="w-11 h-11" />
            <div>
              <h1 className="font-extrabold text-lg leading-tight">Smriti Sahyog</h1>
              <p className="text-xs opacity-75">{T('Caregiver Workspace', 'परिवार देखभाल केंद्र', 'Caregiver Workspace')}</p>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-[var(--bg)] border border-[var(--soft)] mb-5 flex items-center gap-3">
            <PersonAvatar type="spouse" name={state.elderlyProfile.preferredName} className="w-11 h-11" />
            <div className="min-w-0">
              <p className="font-bold text-sm truncate">{state.elderlyProfile.fullName}</p>
              <p className="text-xs opacity-75">
                {T('Cared for by', 'देखभाल:', 'Caregiver:')} {state.caregiverSettings.caregiverName}
              </p>
            </div>
          </div>

          <nav className="space-y-1.5" aria-label="Caregiver Navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setTab(item.id);
                    setMobileMenuOpen(false);
                    if (item.id === 'alerts') onMarkAlertsRead();
                  }}
                  className={`w-full px-4 py-3 rounded-full font-bold text-sm flex items-center justify-between transition cursor-pointer ${
                    active ? 'bg-[var(--main)] text-[var(--onmain)]' : 'hover:bg-[var(--bg)]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4" />
                    <span>{hi ? item.labelHi : item.label}</span>
                  </span>
                  {item.badge ? (
                    <span className="px-2 py-0.5 rounded-full text-xs bg-[var(--danger)] text-white">{item.badge}</span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-6 pt-4 border-t border-[var(--soft)] space-y-2.5">
          <button
            onClick={() => {
              setSoundEnabled(true);
              playCaregiverAlertBeep();
            }}
            className="smriti-pill-btn ghost w-full text-sm"
          >
            <Volume2 className="w-4 h-4" />
            {soundEnabled ? T('Alert Sound On ✓', 'अलर्ट आवाज़ चालू ✓', 'Alert Sound On ✓') : T('Turn on alert sound', 'अलर्ट की आवाज़ चालू करें', 'Alert sound on karein')}
          </button>
          <button onClick={onSwitchToElderly} className="smriti-pill-btn w-full text-sm">
            <Sparkles className="w-4 h-4" /> {T('Open Primary App', 'मुख्य ऐप खोलें', 'Open Main App')}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-5xl w-full mx-auto space-y-5">
        {/* Live SOS Help Alert Banner (exact HTML #alert flow) */}
        <div
          className={`smriti-card p-5 ${activeHelp ? 'border-4 border-[var(--danger)]' : ''}`}
          role="alert"
        >
          {!activeHelp ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-bold">
                {T('No help requests right now.', 'अभी मदद का कोई अनुरोध नहीं।', 'Abhi koi help request nahi.')}
              </p>
              <span className="px-3 py-1 rounded-full bg-[#2f6b32] text-white text-xs font-extrabold">
                Smriti Companion: {state.saathiDevice.connected ? '✓ Connected' : 'Disconnected'}
              </span>
            </div>
          ) : (
            <div className="space-y-3">
              <h2 className="text-2xl font-extrabold text-[var(--danger)]">
                ⚠ {T('Help requested', 'मदद माँगी गई है', 'Help maangi gayi hai')}
              </h2>
              <p className="font-bold">
                {activeHelp.createdAt} · Contact: {activeHelp.contactName}
              </p>
              <div className="flex flex-wrap gap-2">
                {activeHelp.status === 'open' && (
                  <button
                    onClick={() => onUpdateHelpStatus('acknowledged')}
                    className="smriti-pill-btn flex-1"
                  >
                    {T('I am responding', 'मैं मदद कर रहा/रही हूँ', 'Main aa raha/rahi hoon')}
                  </button>
                )}
                <button
                  onClick={() => onUpdateHelpStatus('resolved')}
                  className="smriti-pill-btn ghost flex-1"
                >
                  {T('Mark resolved', 'सुलझ गया', 'Resolved karein')}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* OVERVIEW TAB */}
        {tab === 'overview' && (
          <div className="space-y-5">
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold">
                {T(`Namaste, ${state.caregiverSettings.caregiverName}`, `नमस्ते ${state.caregiverSettings.caregiverName}`, `Namaste ${state.caregiverSettings.caregiverName}`)}
              </h2>
              <p className="opacity-80">
                {T(
                  `Calm overview of ${state.elderlyProfile.preferredName}’s routines, memories, and companion status.`,
                  `${state.elderlyProfile.preferredNameHi} की दिनचर्या, यादों और साथी डिवाइस की झलक।`,
                  `${state.elderlyProfile.preferredName} ke din ki jhalak.`
                )}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="smriti-card p-5">
                <p className="text-sm font-bold opacity-75">{T('Today’s Routines', 'आज की दिनचर्या', 'Aaj ke Routines')}</p>
                <p className="text-3xl font-extrabold mt-1">
                  {completedRoutines} / {state.routines.length}
                </p>
                <p className="text-xs opacity-75 mt-1">{T('Explicitly confirmed', 'पुष्टि किए गए कदम', 'Confirmed moments')}</p>
              </div>
              <div className="smriti-card p-5">
                <p className="text-sm font-bold opacity-75">{T('Memory Box & Games', 'यादें व खेल सत्र', 'Memories & Games')}</p>
                <p className="text-3xl font-extrabold mt-1">{totalSessions}</p>
                <p className="text-xs opacity-75 mt-1">{state.memories.length} memories saved</p>
              </div>
              <div className="smriti-card p-5">
                <p className="text-sm font-bold opacity-75">Smriti Companion</p>
                <p className="text-2xl font-extrabold mt-1">
                  {state.saathiDevice.connected ? `${state.saathiDevice.batteryLevel}%` : 'Offline'}
                </p>
                <p className="text-xs opacity-75 mt-1">{state.saathiDevice.lastKnownLocation}</p>
              </div>
            </div>

            {/* Today's Proactive Check-ins Log */}
            <section className="smriti-card p-5 space-y-3">
              <h3 className="text-xl font-extrabold">{T('Today’s check-ins', 'आज के हाल-चाल', 'Aaj ke check-ins')}</h3>
              {!state.proactive.consent.notify ? (
                <p className="text-sm opacity-80">
                  {T(
                    'The user has not allowed sharing check-in results.',
                    'नतीजे साझा करने की अनुमति नहीं है।',
                    'Results share karne ki permission nahi hai.'
                  )}
                </p>
              ) : (
                <div className="space-y-2">
                  {state.proactive.todayLog.map((entry) => (
                    <div key={entry.id} className="p-3 rounded-2xl border-2 border-[var(--soft)] flex items-center justify-between">
                      <div>
                        <p className="font-bold">{hi ? entry.labelHi : entry.label}</p>
                        <p className="text-xs opacity-75">
                          {entry.status} · {entry.attempts}×
                        </p>
                      </div>
                      <span className="text-xs font-bold opacity-75">{entry.timestamp}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* ROUTINES TAB */}
        {tab === 'routines' && (
          <div className="space-y-5">
            <h2 className="text-2xl font-extrabold">{T('Manage Routines & Reminders', 'दिनचर्या और दवाई प्रबंधन', 'Manage Routines')}</h2>

            <form onSubmit={handleCreateRoutine} className="smriti-card p-5 space-y-3">
              <h3 className="font-extrabold text-lg flex items-center gap-2">
                <Plus className="w-5 h-5" /> {T('Add Reminder (Syncs Instantly)', 'नया रिमाइंडर जोड़ें', 'Add Reminder')}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  value={newRTitle}
                  onChange={(e) => setNewRTitle(e.target.value)}
                  placeholder="Title (e.g., Evening Tulsi Watering)"
                  className="sm:col-span-2 min-h-[48px] px-4 rounded-full border-2 border-[var(--main)] bg-[var(--bg)]"
                  required
                />
                <input
                  value={newRTime}
                  onChange={(e) => setNewRTime(e.target.value)}
                  placeholder="04:30 PM"
                  className="min-h-[48px] px-4 rounded-full border-2 border-[var(--main)] bg-[var(--bg)]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <select
                  value={newRCat}
                  onChange={(e) => setNewRCat(e.target.value as RoutineCategory)}
                  className="min-h-[48px] px-4 rounded-full border-2 border-[var(--main)] bg-[var(--bg)]"
                >
                  <option value="medication">Medication</option>
                  <option value="water">Water Intake</option>
                  <option value="meals">Meals</option>
                  <option value="exercise">Walk & Exercise</option>
                  <option value="sleep">Sleep & Rest</option>
                  <option value="appointment">Appointment</option>
                  <option value="personal_care">Personal Care</option>
                </select>
                <input
                  value={newRInstr}
                  onChange={(e) => setNewRInstr(e.target.value)}
                  placeholder="Warm instruction"
                  className="sm:col-span-2 min-h-[48px] px-4 rounded-full border-2 border-[var(--main)] bg-[var(--bg)]"
                />
              </div>
              <button type="submit" className="smriti-pill-btn">
                Save & Sync to Primary App
              </button>
            </form>

            <div className="space-y-3">
              {state.routines.map((r) => (
                <div key={r.id} className="smriti-card p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-[var(--peach)] mr-2">{r.time}</span>
                    <span className="text-xs font-bold uppercase opacity-75">
                      {r.category} · {r.status}
                    </span>
                    <p className="font-bold mt-1">{hi ? r.titleHi : r.title}</p>
                    <p className="text-sm opacity-80">{hi ? r.instructionsHi : r.instructions}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {r.status !== 'completed' && (
                      <button
                        onClick={() => onCaregiverCompleteRoutine(r.id)}
                        className="px-4 py-2 rounded-full bg-[var(--main)] text-[var(--onmain)] text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" /> Confirm Assisted
                      </button>
                    )}
                    <button
                      onClick={() => onDeleteRoutine(r.id)}
                      className="p-2.5 rounded-full border border-[var(--soft)] text-[var(--danger)] cursor-pointer"
                      aria-label="Delete routine"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* MEMORY LIBRARY TAB */}
        {tab === 'memories' && (
          <div className="space-y-5">
            <h2 className="text-2xl font-extrabold">{T('Manage Memory Box', 'यादें संभालें', 'Manage Memory Box')}</h2>

            <form onSubmit={handleCreateMemory} className="smriti-card p-5 space-y-3">
              <h3 className="font-extrabold text-lg">+ Add Memory (with Verification & Permission)</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  value={newMTitle}
                  onChange={(e) => setNewMTitle(e.target.value)}
                  placeholder="Title"
                  className="min-h-[48px] px-4 rounded-full border-2 border-[var(--main)] bg-[var(--bg)]"
                  required
                />
                <select
                  value={newMCat}
                  onChange={(e) => setNewMCat(e.target.value as MemoryCategory)}
                  className="min-h-[48px] px-4 rounded-full border-2 border-[var(--main)] bg-[var(--bg)]"
                >
                  <option value="family_photos">My Family Photo</option>
                  <option value="voice_messages">Voice Recording / Note</option>
                  <option value="life_stories">My Life Story</option>
                  <option value="familiar_places">Favourite Place</option>
                  <option value="favorite_songs">Music and Stories</option>
                  <option value="milestones">Birthday / Milestone</option>
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  value={newMPeople}
                  onChange={(e) => setNewMPeople(e.target.value)}
                  placeholder="People in it (comma separated)"
                  className="min-h-[46px] px-4 rounded-full border-2 border-[var(--soft)] bg-[var(--bg)]"
                />
                <input
                  value={newMRel}
                  onChange={(e) => setNewMRel(e.target.value)}
                  placeholder="Relationship"
                  className="min-h-[46px] px-4 rounded-full border-2 border-[var(--soft)] bg-[var(--bg)]"
                />
                <input
                  value={newMPlace}
                  onChange={(e) => setNewMPlace(e.target.value)}
                  placeholder="Place (leave empty if unknown)"
                  className="min-h-[46px] px-4 rounded-full border-2 border-[var(--soft)] bg-[var(--bg)]"
                />
              </div>
              <textarea
                value={newMStory}
                onChange={(e) => setNewMStory(e.target.value)}
                rows={3}
                placeholder="Family’s description or voice script…"
                className="w-full p-3.5 rounded-2xl border-2 border-[var(--main)] bg-[var(--bg)]"
                required
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newMVerified}
                    onChange={(e) => setNewMVerified(e.target.checked)}
                    className="w-5 h-5 accent-[var(--main)]"
                  />
                  <span>I confirm these names & relationship are correct</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newMConsent}
                    onChange={(e) => setNewMConsent(e.target.checked)}
                    className="w-5 h-5 accent-[var(--main)]"
                  />
                  <span>I have permission to save this</span>
                </label>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[var(--peach)] font-bold text-sm cursor-pointer">
                    <Upload className="w-4 h-4" />
                    <span>{newMPhoto ? 'Photo Attached ✓' : 'Upload Photo'}</span>
                    <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                  </label>
                  <button
                    type="button"
                    onClick={toggleFamilyVoiceRecorder}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-full font-bold text-sm cursor-pointer ${
                      recordingVoiceNote ? 'bg-[var(--danger)] text-white' : 'bg-[var(--peach)]'
                    }`}
                  >
                    {recordingVoiceNote ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                    <span>{recordingVoiceNote ? 'Stop Voice Note' : newMAudio ? 'Re-record Voice Note' : 'Record Voice Note'}</span>
                  </button>
                  <label className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[var(--soft)] bg-[var(--bg)] font-bold text-sm cursor-pointer">
                    <Volume2 className="w-4 h-4" />
                    <span>{newMAudio ? 'Audio Attached ✓' : 'Upload Audio'}</span>
                    <input type="file" accept="audio/*" onChange={handleAudioUpload} className="hidden" />
                  </label>
                  <select
                    value={newMVisibility}
                    onChange={(e) => setNewMVisibility(e.target.value as 'all' | 'family')}
                    className="min-h-[42px] px-3 rounded-full border border-[var(--soft)] bg-[var(--bg)] text-sm"
                  >
                    <option value="all">User & Family</option>
                    <option value="family">Family Screen Only</option>
                  </select>
                </div>

                <button type="submit" disabled={!newMConsent} className="smriti-pill-btn">
                  Save Memory & Sync
                </button>
              </div>
              {voiceNoteError && <p className="text-xs font-bold text-[var(--danger)]">{voiceNoteError}</p>}
              {newMAudio && (
                <div className="p-3 rounded-2xl border border-[var(--soft)] bg-[var(--bg)] space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>🎙️ Attached Family Voice Message Preview</span>
                    <button type="button" onClick={() => setNewMAudio(undefined)} className="underline cursor-pointer">
                      Remove
                    </button>
                  </div>
                  <audio controls src={newMAudio} className="w-full" />
                </div>
              )}
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {state.memories.map((m) => (
                <div key={m.id} className="smriti-card p-4 space-y-2.5">
                  <MemoryIllustration illustrationKey={m.illustrationKey} photoUrl={m.photoUrl} title={m.title} className="w-full h-36" />
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-extrabold">{hi ? m.titleHi : m.title}</h4>
                      <p className="text-xs font-bold text-[var(--terracotta)]">
                        {hi ? m.relationshipsHi : m.relationships} · {m.visibility === 'family' ? 'Family Only' : 'Visible to User'}
                      </p>
                    </div>
                    <button onClick={() => onDeleteMemory(m.id)} className="p-2 rounded-full text-[var(--danger)] cursor-pointer">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-sm opacity-80 line-clamp-2">{hi ? m.storyHi : m.story}</p>
                  {m.recordedAudioDataUrl && <audio controls src={m.recordedAudioDataUrl} className="w-full" />}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PERSONAL FACTS TAB */}
        {tab === 'facts' && (
          <div className="space-y-4">
            <h2 className="text-2xl font-extrabold">{T('Personal Facts (Source of Truth)', 'निजी जानकारी', 'Personal Facts')}</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const changed = (Object.keys(factsDraft) as (keyof PersonalFacts)[]).filter(
                  (k) => factsDraft[k] !== state.personalFacts[k]
                );
                onSavePersonalFacts(factsDraft, changed);
              }}
              className="smriti-card p-5 space-y-3"
            >
              <p className="text-sm opacity-85">
                Smriti answers only from what is saved here. Empty fields are never guessed.
              </p>
              {FACT_DEFINITIONS.map((def) => {
                const meta = state.factMeta[def.key];
                return (
                  <label key={def.key} className="block space-y-1">
                    <span className="text-sm font-bold">{tr(lang, def.en, def.hi, def.hg)}</span>
                    <input
                      value={factsDraft[def.key]}
                      onChange={(e) => setFactsDraft((d) => ({ ...d, [def.key]: e.target.value }))}
                      className="w-full min-h-[46px] px-4 rounded-full border-2 border-[var(--main)] bg-[var(--bg)]"
                    />
                    {meta && (
                      <small className="text-xs opacity-70 block pl-2">
                        {meta.by} · {new Date(meta.at).toLocaleDateString('en-IN')}
                      </small>
                    )}
                  </label>
                );
              })}
              <button type="submit" className="smriti-pill-btn w-full">
                Save Personal Facts
              </button>
            </form>
          </div>
        )}

        {/* ENGAGEMENT TRENDS TAB */}
        {tab === 'trends' && (
          <div className="space-y-5">
            <h2 className="text-2xl font-extrabold">{T('Personal Baseline & Engagement Trends', 'दैनिक सहभागिता रुझान', 'Engagement Trends')}</h2>
            <div className="smriti-card p-4 flex items-start gap-2.5 text-sm">
              <ShieldCheck className="w-5 h-5 text-[var(--main)] shrink-0 mt-0.5" />
              <span>
                These gentle charts reflect daily routine comfort, game sessions, and hint use. Smriti Sahyog never presents clinical cognitive scores or predictive disease analytics.
              </span>
            </div>

            <div className="smriti-card p-5 space-y-4">
              <h3 className="font-extrabold text-lg">7-Day Routine Completion & Participation</h3>
              <div className="grid grid-cols-7 gap-2 items-end h-48 pt-4">
                {state.engagementHistory.map((d) => {
                  const pct = Math.round((d.routinesCompleted / Math.max(1, d.routinesTotal)) * 100);
                  return (
                    <div key={d.day} className="flex flex-col items-center gap-1 h-full justify-end">
                      <span className="text-xs font-bold">{pct}%</span>
                      <div className="w-full max-w-[40px] bg-[var(--bg)] rounded-2xl h-32 flex items-end overflow-hidden border border-[var(--soft)]">
                        <div className="w-full bg-[var(--main)] rounded-t-xl" style={{ height: `${pct}%` }} />
                      </div>
                      <span className="text-xs font-bold">{hi ? d.dayHi : d.day}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="smriti-card p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {Object.values(state.gameProgress).map((g) => (
                <div key={g.gameId} className="p-3.5 rounded-2xl bg-[var(--bg)] border border-[var(--soft)] flex items-center justify-between">
                  <div>
                    <p className="font-bold capitalize">{g.gameId.replace('_', ' ')}</p>
                    <p className="text-xs opacity-75">
                      {g.sessionsPlayed} sessions · {g.hintsUsedTotal} gentle hints
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-[var(--peach)] text-xs font-bold">
                    Comfort {g.level}/5
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SMRITI SAATHI DEVICE TAB */}
        {tab === 'device' && (
          <ConnectAndSaathiView
            state={state}
            onBack={() => setTab('overview')}
            onUpdateDevice={onUpdateDevice}
            onSwitchToCompanionMode={onSwitchToElderly}
            onOpenSos={onOpenSos}
            onLogOutdoorHelp={onLogOutdoorHelp}
          />
        )}

        {/* PROFILE & CONTACTS TAB */}
        {tab === 'profile' && (
          <div className="space-y-5">
            <h2 className="text-2xl font-extrabold">Profile, Landmarks & Emergency Contacts</h2>
            <div className="smriti-card p-5 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs font-bold">Full Name</span>
                  <input
                    value={state.elderlyProfile.fullName}
                    onChange={(e) => onUpdateProfile({ fullName: e.target.value })}
                    className="mt-1 w-full min-h-[46px] px-4 rounded-full border-2 border-[var(--main)] bg-[var(--bg)]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-bold">Preferred Name</span>
                  <input
                    value={state.elderlyProfile.preferredName}
                    onChange={(e) => onUpdateProfile({ preferredName: e.target.value })}
                    className="mt-1 w-full min-h-[46px] px-4 rounded-full border-2 border-[var(--main)] bg-[var(--bg)]"
                  />
                </label>
              </div>
              <label className="block">
                <span className="text-xs font-bold">Home Address</span>
                <input
                  value={state.elderlyProfile.homeAddress}
                  onChange={(e) => onUpdateProfile({ homeAddress: e.target.value })}
                  className="mt-1 w-full min-h-[46px] px-4 rounded-full border-2 border-[var(--main)] bg-[var(--bg)]"
                />
              </label>
              <label className="block">
                <span className="text-xs font-bold">Landmarks on the way home (one per line)</span>
                <textarea
                  rows={3}
                  value={state.elderlyProfile.landmarks}
                  onChange={(e) => onUpdateProfile({ landmarks: e.target.value })}
                  className="mt-1 w-full p-3.5 rounded-2xl border-2 border-[var(--main)] bg-[var(--bg)]"
                />
              </label>
            </div>

            <div className="smriti-card p-5 space-y-3">
              <h3 className="font-extrabold text-lg flex items-center gap-2">
                <Phone className="w-5 h-5" /> Emergency Contacts
              </h3>
              {state.emergencyContacts.map((c) => (
                <div key={c.id} className="p-3 rounded-2xl bg-[var(--bg)] border border-[var(--soft)] flex items-center justify-between">
                  <div>
                    <p className="font-bold">{c.name}</p>
                    <p className="text-xs opacity-75">
                      {c.relationship} · {c.phone}
                    </p>
                  </div>
                  {!c.isPrimary && (
                    <button onClick={() => onDeleteContact(c.id)} className="p-2 text-[var(--danger)] cursor-pointer">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newCName.trim() || !newCPhone.trim()) return;
                  onAddContact({
                    id: `ec-${Date.now()}`,
                    name: newCName.trim(),
                    relationship: newCRel.trim() || 'Family',
                    relationshipHi: newCRel.trim() || 'परिवार',
                    roleKey: 'other',
                    phone: newCPhone.trim(),
                    isPrimary: false,
                    avatarColor: '#7D9B76',
                  });
                  setNewCName('');
                  setNewCRel('');
                  setNewCPhone('');
                }}
                className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2"
              >
                <input
                  value={newCName}
                  onChange={(e) => setNewCName(e.target.value)}
                  placeholder="Name"
                  className="min-h-[44px] px-3 rounded-full border border-[var(--soft)] bg-[var(--bg)]"
                />
                <input
                  value={newCRel}
                  onChange={(e) => setNewCRel(e.target.value)}
                  placeholder="Relationship"
                  className="min-h-[44px] px-3 rounded-full border border-[var(--soft)] bg-[var(--bg)]"
                />
                <input
                  value={newCPhone}
                  onChange={(e) => setNewCPhone(e.target.value)}
                  placeholder="+91 ..."
                  className="min-h-[44px] px-3 rounded-full border border-[var(--soft)] bg-[var(--bg)]"
                />
                <button type="submit" className="smriti-pill-btn min-h-[44px]">
                  + Add
                </button>
              </form>
            </div>
          </div>
        )}

        {/* ALERTS & SETTINGS TAB */}
        {tab === 'alerts' && (
          <div className="space-y-5">
            <h2 className="text-2xl font-extrabold">Notifications, Permissions & Alert Log</h2>

            <div className="smriti-card p-5 space-y-3">
              <p className="text-xs font-bold opacity-75">
                Note: Core user consent permissions (voice, proactive check-ins, chat saving) are controlled on the Primary App.
              </p>
              {[
                {
                  key: 'notifyOnMissedRoutine' as const,
                  label: 'Notify caregiver if a scheduled reminder is missed',
                },
                {
                  key: 'notifyOnMedicationConfirm' as const,
                  label: 'Show update when medication is explicitly confirmed',
                },
                {
                  key: 'immediateSosWithoutConfirm' as const,
                  label: 'Immediate SOS call without secondary confirmation dialog',
                },
              ].map((pref) => (
                <label key={pref.key} className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[var(--bg)] border border-[var(--soft)] cursor-pointer">
                  <span className="font-bold text-sm">{pref.label}</span>
                  <input
                    type="checkbox"
                    checked={state.caregiverSettings[pref.key]}
                    onChange={() =>
                      onUpdateCaregiverSettings({ [pref.key]: !state.caregiverSettings[pref.key] })
                    }
                    className="w-6 h-6 accent-[var(--main)]"
                  />
                </label>
              ))}

              <label className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[var(--bg)] border border-[var(--soft)] cursor-pointer">
                <span className="font-bold text-sm">Pause all proactive check-ins</span>
                <input
                  type="checkbox"
                  checked={state.proactive.paused}
                  onChange={(e) => onSaveProactive({ paused: e.target.checked })}
                  className="w-6 h-6 accent-[var(--main)]"
                />
              </label>
            </div>

            <div className="smriti-card p-5 space-y-3">
              <h3 className="font-extrabold text-lg">Recent Alert Log</h3>
              {state.alerts.map((a) => (
                <div key={a.id} className="p-3.5 rounded-2xl bg-[var(--bg)] border border-[var(--soft)]">
                  <div className="flex justify-between">
                    <p className="font-bold">{hi ? a.titleHi : a.title}</p>
                    <span className="text-xs opacity-75">{a.timestamp}</span>
                  </div>
                  <p className="text-sm opacity-80 mt-1">{hi ? a.detailHi : a.detail}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
