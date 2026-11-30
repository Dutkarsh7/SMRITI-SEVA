import React, { useState } from 'react';
import {
  Volume2,
  ArrowRight,
  ArrowLeft,
  Heart,
  UserCheck,
  Bluetooth,
  CheckCircle2,
  Sparkles,
  Phone,
  Clock,
  MapPin,
  Smartphone,
} from 'lucide-react';
import { AppState, Language, UserRole } from '../types';
import { SmritiBot } from './SmritiBot';
import { speakText, stopSpeaking } from '../utils/speech';
import { tr } from '../i18n/translations';

interface Props {
  state: AppState;
  onUpdateState: (updater: (prev: AppState) => AppState) => void;
  onComplete: (role: UserRole) => void;
}

const SUGGESTED_INTERESTS = [
  { en: 'Gardening & Tulsi', hi: 'बागवानी और तुलसी' },
  { en: 'Old Hindi Songs', hi: 'पुराने हिंदी गीत' },
  { en: 'Afternoon Chai', hi: 'शाम की चाय' },
  { en: 'Morning Walks', hi: 'सुबह की सैर' },
  { en: 'Storytelling', hi: 'कहानियाँ सुनाना' },
  { en: 'Cooking & Recipes', hi: 'खाना बनाना' },
];

export const OnboardingFlow: React.FC<Props> = ({ state, onUpdateState, onComplete }) => {
  const [step, setStep] = useState<number>(0);
  const [pairingState, setPairingState] = useState<'idle' | 'scanning' | 'paired'>(
    state.saathiDevice.paired ? 'paired' : 'idle'
  );
  const [selectedRole, setSelectedRole] = useState<UserRole>(state.role);
  const [preferredName, setPreferredName] = useState(state.elderlyProfile.preferredName);
  const [preferredNameHi, setPreferredNameHi] = useState(state.elderlyProfile.preferredNameHi);
  const [homeAddress, setHomeAddress] = useState(state.elderlyProfile.homeAddress);
  const [caregiverName, setCaregiverName] = useState(state.caregiverSettings.caregiverName);
  const [relationship, setRelationship] = useState(state.elderlyProfile.relationshipLabel);
  const [interests, setInterests] = useState<string[]>(state.elderlyProfile.interests);
  const [primaryContactName, setPrimaryContactName] = useState(
    state.emergencyContacts[0]?.name || 'Ananya Sharma'
  );
  const [primaryContactPhone, setPrimaryContactPhone] = useState(
    state.emergencyContacts[0]?.phone || '+91 90000 00001'
  );

  const lang = state.language;
  const hi = lang === 'hi';
  const T = (en: string, h: string, hg: string) => tr(lang, en, h, hg);

  const setLanguage = (l: Language) => {
    stopSpeaking();
    onUpdateState((prev) => ({ ...prev, language: l }));
  };

  const readStepAloud = () => {
    const promptsEn = [
      'Namaste! Welcome to Smriti Sahyog. Remember the feeling, reconnect with the world. Choose your mode or explore the demo right away.',
      'Choose your preferred language: English, Hindi, or Hinglish.',
      'Let us personalize your profile with a warm name and familiar home address.',
      'Select favorite interests and activities you enjoy.',
      'Review daily gentle routines like morning water, meals, and medicines.',
      'Confirm your trusted family emergency contact.',
      'Pair your Smriti Companion device or skip for now.',
    ];
    const promptsHi = [
      'नमस्ते! स्मृति सहयोग में आपका स्वागत है। अहसास को संजोएँ, दुनिया से फिर जुड़ें।',
      'अपनी पसंदीदा भाषा चुनें: अंग्रेज़ी, हिंदी या हिंग्लिश।',
      'कृपया अपना प्यारा नाम और घर का पता लिखें।',
      'अपनी पसंदीदा गतिविधियाँ और शौक चुनें।',
      'सुबह का पानी, भोजन और दवाई जैसी सरल दिनचर्या देखें।',
      'अपने भरोसेमंद पारिवारिक आपातकालीन संपर्क की पुष्टि करें।',
      'स्मृति साथी डिवाइस जोड़ें, या आगे बढ़ें।',
    ];
    speakText(hi ? promptsHi[step] : promptsEn[step], lang, 'slow');
  };

  const handleToggleInterest = (item: string) => {
    setInterests((prev) => (prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]));
  };

  const handleScanPair = () => {
    setPairingState('scanning');
    window.setTimeout(() => {
      setPairingState('paired');
      onUpdateState((prev) => ({
        ...prev,
        saathiDevice: { ...prev.saathiDevice, paired: true, connected: true },
      }));
    }, 1400);
  };

  const finishOnboarding = (roleToLaunch: UserRole) => {
    stopSpeaking();
    onUpdateState((prev) => ({
      ...prev,
      hasCompletedOnboarding: true,
      role: roleToLaunch,
      elderlyProfile: {
        ...prev.elderlyProfile,
        preferredName: preferredName.trim() || prev.elderlyProfile.preferredName,
        preferredNameHi: preferredNameHi.trim() || prev.elderlyProfile.preferredNameHi,
        homeAddress: homeAddress.trim() || prev.elderlyProfile.homeAddress,
        relationshipLabel: relationship.trim() || prev.elderlyProfile.relationshipLabel,
        interests: interests.length ? interests : prev.elderlyProfile.interests,
      },
      personalFacts: {
        ...prev.personalFacts,
        preferredName: preferredName.trim() || prev.personalFacts.preferredName,
        homeDescription: homeAddress.trim() || prev.personalFacts.homeDescription,
      },
      caregiverSettings: {
        ...prev.caregiverSettings,
        caregiverName: caregiverName.trim() || prev.caregiverSettings.caregiverName,
      },
      emergencyContacts: prev.emergencyContacts.map((c, i) =>
        i === 0 ? { ...c, name: primaryContactName, phone: primaryContactPhone } : c
      ),
    }));
    onComplete(roleToLaunch);
  };

  const totalSteps = 7;

  return (
    <div className="min-h-screen bg-[var(--bg)] pb-12">
      <header className="smriti-header-blob">
        <h1 className="text-3xl font-extrabold m-0">Smriti Sahyog</h1>
        <p className="text-base opacity-95 m-0">
          {T(
            'Remember the feeling. Reconnect with the world.',
            'अहसास को संजोएँ। दुनिया से फिर जुड़ें।',
            'Remember the feeling. Reconnect with the world.'
          )}
        </p>
      </header>

      <div className="max-w-xl mx-auto px-4 -mt-5">
        <div className="smriti-card p-6 sm:p-7 space-y-5 shadow-md">
          {/* Language & Read Aloud Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1.5">
              {(['en', 'hi', 'hg'] as const).map((l) => (
                <button
                  key={l}
                  onClick={() => setLanguage(l)}
                  aria-pressed={lang === l}
                  className={`px-3.5 py-1.5 rounded-full border-2 text-sm font-bold cursor-pointer ${
                    lang === l ? 'bg-[var(--main)] text-[var(--onmain)] border-[var(--main)]' : 'border-[var(--soft)]'
                  }`}
                >
                  {l === 'en' ? 'English' : l === 'hi' ? 'हिन्दी' : 'Hinglish'}
                </button>
              ))}
            </div>
            <button onClick={readStepAloud} className="px-3.5 py-1.5 rounded-full bg-[var(--peach)] font-bold text-sm flex items-center gap-1.5 cursor-pointer">
              <Volume2 className="w-4 h-4" />
              <span>{T('Read Aloud', 'सुनें', 'Sunein')}</span>
            </button>
          </div>

          {step > 0 && (
            <div>
              <div className="flex justify-between text-xs font-bold opacity-75 mb-1">
                <span>{hi ? `चरण ${step} / ${totalSteps - 1}` : `Step ${step} of ${totalSteps - 1}`}</span>
                <span>{Math.round((step / (totalSteps - 1)) * 100)}%</span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-[var(--soft)] overflow-hidden">
                <div className="h-full bg-[var(--main)] rounded-full transition-all" style={{ width: `${(step / (totalSteps - 1)) * 100}%` }} />
              </div>
            </div>
          )}

          {step === 0 && (
            <div className="space-y-4 text-center">
              <SmritiBot state="idle" pose="wave" />
              <div className="smriti-bubble">
                {T('Namaste! How would you like to begin?', 'नमस्ते! आप कैसे शुरुआत करना चाहेंगे?', 'Namaste! Kaise shuru karein?')}
              </div>

              <div className="grid gap-2.5 text-left">
                <button
                  onClick={() => {
                    setSelectedRole('elderly');
                    setStep(1);
                  }}
                  className="smriti-card p-4 flex items-center gap-3.5 hover:border-[var(--main)] cursor-pointer"
                >
                  <div className="w-12 h-12 rounded-full bg-[var(--main)] text-[var(--onmain)] flex items-center justify-center shrink-0">
                    <Heart className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="font-extrabold text-lg">{T('Elderly / Primary App Setup', 'मैं अपने लिए उपयोग कर रहा/रही हूँ', 'Apne liye setup karein')}</p>
                    <p className="text-sm opacity-80">{T('Warm voice companion, routines & Memory Box', 'आवाज़ साथी, दिनचर्या और यादों का बक्सा', 'Voice saathi, routines & Memory Box')}</p>
                  </div>
                </button>

                <button
                  onClick={() => {
                    setSelectedRole('caregiver');
                    setStep(1);
                  }}
                  className="smriti-card p-4 flex items-center gap-3.5 hover:border-[var(--main)] cursor-pointer"
                >
                  <div className="w-12 h-12 rounded-full bg-[var(--accent)] text-white flex items-center justify-center shrink-0">
                    <UserCheck className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="font-extrabold text-lg">{T('Family Caregiver Setup', 'मैं परिवार का देखभालकर्ता हूँ', 'Family Caregiver Setup')}</p>
                    <p className="text-sm opacity-80">{T('Manage personal facts, memories, alerts & pairing', 'तथ्य, यादें, अलर्ट और डिवाइस जोड़ें', 'Facts, yaadein, alerts & pairing')}</p>
                  </div>
                </button>

                <button onClick={() => finishOnboarding('companion')} className="smriti-card p-4 flex items-center gap-3.5 hover:border-[var(--main)] cursor-pointer">
                  <div className="w-12 h-12 rounded-full bg-[var(--peach)] flex items-center justify-center shrink-0">
                    <Smartphone className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="font-extrabold text-lg">{T('Pair as Companion Device', 'साथी डिवाइस के रूप में खोलें', 'Companion Device Mode')}</p>
                    <p className="text-sm opacity-80">{T('Second-screen companion mode with 6-digit pairing', '6 अंकों के कोड से दूसरे फ़ोन पर साथी चलाएँ', '6-digit code se second phone pair karein')}</p>
                  </div>
                </button>
              </div>

              <div className="pt-2 border-t-2 border-dashed border-[var(--soft)] grid sm:grid-cols-2 gap-2.5">
                <button onClick={() => finishOnboarding('elderly')} className="smriti-pill-btn w-full">
                  <Sparkles className="w-4 h-4" /> {T('Explore Primary Demo', 'डेमो शुरू करें (सावित्री जी)', 'Explore Primary Demo')}
                </button>
                <button onClick={() => finishOnboarding('caregiver')} className="smriti-pill-btn ghost w-full">
                  <UserCheck className="w-4 h-4" /> {T('Open Caregiver Demo', 'देखभालकर्ता डेमो', 'Open Caregiver Demo')}
                </button>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <h2 className="text-2xl font-extrabold">{T('Choose Your Language', 'अपनी भाषा चुनें', 'Bhasha Chunein')}</h2>
              <div className="grid gap-3">
                {(
                  [
                    ['en', 'English', 'Clear, patient & reassuring English'],
                    ['hi', 'हिन्दी (Hindi)', 'सरल, मधुर और सम्मानजनक हिंदी'],
                    ['hg', 'Hinglish', 'Natural everyday Hindi + English mix'],
                  ] as const
                ).map(([id, title, sub]) => (
                  <button
                    key={id}
                    onClick={() => setLanguage(id)}
                    className={`p-4 rounded-3xl border-2 text-left cursor-pointer ${
                      lang === id ? 'border-[var(--main)] bg-[var(--peach)]' : 'border-[var(--soft)]'
                    }`}
                  >
                    <p className="text-xl font-extrabold">{title}</p>
                    <p className="text-sm opacity-80">{sub}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              <h2 className="text-2xl font-extrabold">{T('Personalize Profile', 'प्रोफ़ाइल जानकारी', 'Profile Details')}</h2>
              <label className="block">
                <span className="text-sm font-bold">{T('Preferred Name (English)', 'पसंदीदा नाम', 'Preferred Name')}</span>
                <input
                  value={preferredName}
                  onChange={(e) => setPreferredName(e.target.value)}
                  className="mt-1 w-full min-h-[48px] px-4 rounded-full border-2 border-[var(--main)] bg-[var(--bg)]"
                />
              </label>
              <label className="block">
                <span className="text-sm font-bold">{T('Name in Hindi', 'हिंदी में नाम', 'Hindi Name')}</span>
                <input
                  value={preferredNameHi}
                  onChange={(e) => setPreferredNameHi(e.target.value)}
                  className="mt-1 w-full min-h-[48px] px-4 rounded-full border-2 border-[var(--main)] bg-[var(--bg)]"
                />
              </label>
              {selectedRole === 'caregiver' && (
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-sm font-bold">Caregiver Name</span>
                    <input
                      value={caregiverName}
                      onChange={(e) => setCaregiverName(e.target.value)}
                      className="mt-1 w-full min-h-[46px] px-4 rounded-full border-2 border-[var(--soft)] bg-[var(--bg)]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-sm font-bold">Relationship</span>
                    <input
                      value={relationship}
                      onChange={(e) => setRelationship(e.target.value)}
                      className="mt-1 w-full min-h-[46px] px-4 rounded-full border-2 border-[var(--soft)] bg-[var(--bg)]"
                    />
                  </label>
                </div>
              )}
              <label className="block">
                <span className="text-sm font-bold flex items-center gap-1">
                  <MapPin className="w-4 h-4" /> {T('Home Address', 'घर का पता', 'Home Address')}
                </span>
                <input
                  value={homeAddress}
                  onChange={(e) => setHomeAddress(e.target.value)}
                  className="mt-1 w-full min-h-[48px] px-4 rounded-full border-2 border-[var(--main)] bg-[var(--bg)]"
                />
              </label>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <h2 className="text-2xl font-extrabold">{T('Interests & Activities', 'पसंदीदा शौक', 'Interests')}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {SUGGESTED_INTERESTS.map((item) => {
                  const active = interests.includes(item.en);
                  return (
                    <button
                      key={item.en}
                      onClick={() => handleToggleInterest(item.en)}
                      className={`p-3.5 rounded-2xl border-2 text-left font-bold flex items-center justify-between cursor-pointer ${
                        active ? 'border-[var(--main)] bg-[var(--peach)]' : 'border-[var(--soft)]'
                      }`}
                    >
                      <span>{hi ? item.hi : item.en}</span>
                      {active && <CheckCircle2 className="w-5 h-5 text-[var(--main)]" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-3">
              <h2 className="text-2xl font-extrabold">{T('Daily Gentle Routines', 'दैनिक दिनचर्या', 'Daily Routines')}</h2>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {state.routines.slice(0, 5).map((r) => (
                  <div key={r.id} className="p-3 rounded-2xl border-2 border-[var(--soft)] flex items-center justify-between">
                    <div>
                      <p className="font-bold">{hi ? r.titleHi : r.title}</p>
                      <p className="text-xs opacity-75">{hi ? r.instructionsHi : r.instructions}</p>
                    </div>
                    <span className="text-xs font-bold flex items-center gap-1 shrink-0 ml-2">
                      <Clock className="w-3.5 h-3.5" /> {r.time}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-3">
              <h2 className="text-2xl font-extrabold">{T('Trusted Emergency Contact', 'मुख्य परिवार संपर्क', 'Emergency Contact')}</h2>
              <label className="block">
                <span className="text-sm font-bold">Contact Name</span>
                <input
                  value={primaryContactName}
                  onChange={(e) => setPrimaryContactName(e.target.value)}
                  className="mt-1 w-full min-h-[48px] px-4 rounded-full border-2 border-[var(--main)] bg-[var(--bg)]"
                />
              </label>
              <label className="block">
                <span className="text-sm font-bold flex items-center gap-1">
                  <Phone className="w-4 h-4" /> Phone Number
                </span>
                <input
                  value={primaryContactPhone}
                  onChange={(e) => setPrimaryContactPhone(e.target.value)}
                  className="mt-1 w-full min-h-[48px] px-4 rounded-full border-2 border-[var(--main)] bg-[var(--bg)]"
                />
              </label>
            </div>
          )}

          {step === 6 && (
            <div className="space-y-4 text-center">
              <h2 className="text-2xl font-extrabold">{T('Pair Smriti Companion', 'स्मृति साथी जोड़ें', 'Pair Companion')}</h2>
              <SmritiBot state={pairingState === 'scanning' ? 'thinking' : 'idle'} pose={pairingState === 'paired' ? 'happy' : 'wave'} />
              {pairingState === 'idle' && (
                <button onClick={handleScanPair} className="smriti-pill-btn">
                  <Bluetooth className="w-5 h-5" /> {T('Scan & Pair Pebble (Simulated)', 'साथी जोड़ें (सिम्युलेटेड)', 'Scan & Pair')}
                </button>
              )}
              {pairingState === 'scanning' && <p className="font-bold">Searching for Smriti Companion Pebble #S-204…</p>}
              {pairingState === 'paired' && (
                <p className="font-extrabold text-[var(--main)]">✓ Smriti Companion Pebble #S-204 Paired (Simulated)</p>
              )}
            </div>
          )}

          {step > 0 && (
            <div className="flex items-center justify-between pt-3 border-t-2 border-[var(--soft)]">
              <button onClick={() => setStep((s) => Math.max(0, s - 1))} className="smriti-pill-btn ghost">
                <ArrowLeft className="w-4 h-4" /> {T('Back', 'पीछे', 'Back')}
              </button>
              {step < totalSteps - 1 ? (
                <button onClick={() => setStep((s) => s + 1)} className="smriti-pill-btn">
                  {T('Continue', 'आगे बढ़ें', 'Continue')} <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button onClick={() => finishOnboarding(selectedRole)} className="smriti-pill-btn">
                  <CheckCircle2 className="w-4 h-4" /> {T('Go to Dashboard', 'डैशबोर्ड पर जाएँ', 'Go to Dashboard')}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
