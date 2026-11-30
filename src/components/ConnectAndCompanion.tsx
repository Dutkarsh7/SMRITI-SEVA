import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BatteryCharging,
  Bluetooth,
  CheckCircle2,
  Compass,
  MapPin,
  PhoneCall,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Volume2,
  Wrench,
} from 'lucide-react';
import { AppState, SaathiDeviceState } from '../types';
import { SmritiBot } from './SmritiBot';
import { PortableIdCardIllustration } from './Illustrations';
import { QrCodeBox } from './QrCodeBox';
import { speakText } from '../utils/speech';
import { tr } from '../i18n/translations';

interface Props {
  state: AppState;
  onBack: () => void;
  onUpdateDevice: (patch: Partial<SaathiDeviceState>) => void;
  onSwitchToCompanionMode: () => void;
  onOpenSos: () => void;
  onLogOutdoorHelp: () => void;
}

export const ConnectAndSaathiView: React.FC<Props> = ({
  state,
  onBack,
  onUpdateDevice,
  onSwitchToCompanionMode,
  onOpenSos,
  onLogOutdoorHelp,
}) => {
  const lang = state.language;
  const T = (en: string, hi: string, hg: string) => tr(lang, en, hi, hg);
  const dev = state.saathiDevice;

  const [secondsLeft, setSecondsLeft] = useState(300);
  const [showTroubleshoot, setShowTroubleshoot] = useState(false);
  const [outdoorAssistActive, setOutdoorAssistActive] = useState(false);

  const stepStatus = dev.pairingCode ? 'connecting' : dev.connected ? 'connected' : 'disconnected';
  const appBaseUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : '';

  useEffect(() => {
    if (!dev.pairingExpiresAt) return;
    const id = window.setInterval(() => {
      const rem = Math.max(0, Math.round((dev.pairingExpiresAt! - Date.now()) / 1000));
      setSecondsLeft(rem);
      if (rem === 0) {
        onUpdateDevice({ pairingCode: null, pairingExpiresAt: null });
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [dev.pairingExpiresAt, onUpdateDevice]);

  const startPairing = () => {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    onUpdateDevice({
      pairingCode: code,
      pairingExpiresAt: Date.now() + 5 * 60 * 1000,
    });
    setSecondsLeft(300);
  };

  const simulatePairSuccess = () => {
    onUpdateDevice({
      paired: true,
      connected: true,
      pairingCode: null,
      pairingExpiresAt: null,
      voiceStatus: 'ready',
    });
  };

  const triggerOutdoorAssistance = () => {
    setOutdoorAssistActive(true);
    onUpdateDevice({ portableDetached: true, voiceStatus: 'speaking' });
    onLogOutdoorHelp();
    const guidance = T(
      `Koi baat nahi, ghabraiye mat ${state.elderlyProfile.preferredName}. You are safe. Your saved home address is ${state.elderlyProfile.homeAddress}. Would you like to call ${state.emergencyContacts[0]?.name || 'family'}?`,
      `कोई बात नहीं, घबराइए मत ${state.elderlyProfile.preferredNameHi}। आप सुरक्षित हैं। आपका घर ${state.elderlyProfile.homeAddressHi} है। क्या हम ${state.emergencyContacts[0]?.name || 'परिवार'} को फ़ोन करें?`,
      `Koi baat nahi, ghabraiye mat ${state.elderlyProfile.preferredName}. Aap safe hain. Ghar ka address ${state.elderlyProfile.homeAddress} hai.`
    );
    speakText(guidance, lang, dev.voiceSpeed, () => onUpdateDevice({ voiceStatus: 'ready' }));
  };

  return (
    <div className="space-y-4 pb-8">
      <button onClick={onBack} className="inline-flex items-center gap-1.5 font-bold py-2">
        <ArrowLeft className="w-5 h-5" />
        <span>{T('Back', 'वापस', 'Wapas')}</span>
      </button>

      {/* Main Smriti Companion Card matching HTML #connect */}
      <section className="smriti-card p-6 text-center space-y-4">
        <SmritiBot state={dev.connected ? 'idle' : 'offline'} pose={dev.connected ? 'wave' : 'idle'} />
        <h1 className="text-2xl font-extrabold">Smriti Companion</h1>
        <p className="text-sm opacity-80">
          {T(
            'A warm, plant-inspired companion with expressive eyes and gentle voice cues.',
            'भावपूर्ण आँखों और स्नेहभरी आवाज़ वाला पौधे जैसा शांत साथी।',
            'Expressive eyes aur pyaari aawaz wala plant-inspired saathi.'
          )}
        </p>

        {/* 3-Step Indicator */}
        <ol className="grid grid-cols-3 gap-2 list-none p-0 text-sm font-bold">
          {(['disconnected', 'connecting', 'connected'] as const).map((step) => (
            <li
              key={step}
              aria-current={stepStatus === step ? 'step' : undefined}
              className={`p-2.5 rounded-2xl border-2 ${
                stepStatus === step
                  ? 'border-[var(--main)] bg-[var(--main)] text-[var(--onmain)] font-extrabold'
                  : 'border-dashed border-[var(--soft)] opacity-75'
              }`}
            >
              {step === 'disconnected' && T('Disconnected', 'जुड़ा नहीं', 'Disconnected')}
              {step === 'connecting' && T('Connecting', 'जुड़ रहा है', 'Connecting')}
              {step === 'connected' && T('Connected', 'जुड़ा हुआ', 'Connected')}
            </li>
          ))}
        </ol>

        <div className="grid gap-2.5">
          <button onClick={startPairing} className="smriti-pill-btn w-full text-lg">
            <Bluetooth className="w-5 h-5" /> {T('Connect New Device', 'नया डिवाइस जोड़ें', 'Naya Device Jodein')}
          </button>

          {dev.paired && (
            <button
              onClick={() => onUpdateDevice({ connected: !dev.connected, pairingCode: null })}
              className="smriti-pill-btn ghost w-full"
            >
              {dev.connected
                ? T('Disconnect Device (Simulate Offline)', 'डिवाइस हटाएँ (ऑफ़लाइन टेस्ट)', 'Disconnect Device')
                : T('Reconnect Paired Pebble', 'जुड़ा डिवाइस फिर जोड़ें', 'Reconnect Device')}
            </button>
          )}

          <button onClick={onSwitchToCompanionMode} className="smriti-pill-btn ghost w-full">
            {T('Use this device as the companion', 'इस डिवाइस को साथी बनाएँ', 'Is device ko companion banayein')}
          </button>
        </div>

        <p className="text-xs opacity-75 border-t-2 border-dashed border-[var(--soft)] pt-3">
          {T(
            'Web demo pairing. This simulates physical companion pairing & Bluetooth.',
            'वेब डेमो पेयरिंग। यह असली हार्डवेयर और ब्लूटूथ का सिम्युलेशन है।',
            'Web demo pairing. Yeh physical companion aur Bluetooth ka simulation hai.'
          )}
        </p>
      </section>

      {/* QR + 6-Digit Pairing Box */}
      {dev.pairingCode && (
        <section className="smriti-card p-6 text-center space-y-3 border-3 border-[var(--accent)]">
          <h2 className="text-xl font-extrabold">
            {T('Scan this on the second device', 'दूसरे डिवाइस से इसे स्कैन करें', 'Doosre device se scan karein')}
          </h2>
          <QrCodeBox value={`${appBaseUrl}#join-${dev.pairingCode}`} label="Companion Pairing QR Code" />
          <p className="text-sm">
            {T('Or choose "Companion Device" and enter this 6-digit code:', 'या "साथी डिवाइस" चुनकर यह 6 अंकों का कोड लिखें:', 'Ya "Companion Mode" chunein aur yeh code daalein:')}
          </p>
          <p className="text-4xl font-extrabold tracking-widest">
            {dev.pairingCode.slice(0, 3)} {dev.pairingCode.slice(3)}
          </p>
          <p className="text-sm font-bold opacity-80">
            {T('Code expires in', 'कोड समाप्त होगा', 'Code expire hoga')} {Math.floor(secondsLeft / 60)}:
            {String(secondsLeft % 60).padStart(2, '0')}
          </p>
          <div className="flex flex-wrap gap-2 justify-center pt-1">
            <button onClick={simulatePairSuccess} className="smriti-pill-btn">
              <CheckCircle2 className="w-4 h-4" /> {T('Simulate Pairing Complete', 'पेयरिंग पूरी करें (डेमो)', 'Pairing Complete (Demo)')}
            </button>
            <button
              onClick={() => onUpdateDevice({ pairingCode: null, pairingExpiresAt: null })}
              className="smriti-pill-btn ghost"
            >
              {T('Cancel', 'रद्द करें', 'Cancel')}
            </button>
          </div>
        </section>
      )}

      {/* Battery & Hardware Controls */}
      <section className="smriti-card p-5 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="p-4 rounded-2xl bg-[var(--bg)] border border-[var(--soft)]">
            <p className="text-xs font-bold opacity-75 flex items-center gap-1.5">
              <BatteryCharging className="w-4 h-4 text-[var(--main)]" />
              {T('Battery', 'बैटरी', 'Battery')}
            </p>
            <p className="text-2xl font-extrabold mt-1">{dev.batteryLevel}%</p>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--bg)] border border-[var(--soft)]">
            <p className="text-xs font-bold opacity-75 flex items-center gap-1.5">
              <Volume2 className="w-4 h-4 text-[var(--terracotta)]" />
              {T('Voice Pace', 'बोलने की गति', 'Voice Pace')}
            </p>
            <button
              onClick={() => onUpdateDevice({ voiceSpeed: dev.voiceSpeed === 'slow' ? 'normal' : 'slow' })}
              className="mt-1 px-3 py-1 rounded-full bg-[var(--main)] text-[var(--onmain)] text-sm font-bold"
            >
              {dev.voiceSpeed === 'slow' ? T('Gentle Slow', 'धीमी', 'Slow') : T('Normal', 'सामान्य', 'Normal')}
            </button>
          </div>
        </div>

        {/* Detachable Portable ID-card Companion (Flow G) */}
        <div className="p-5 rounded-3xl bg-[var(--peach)] border-2 border-[var(--soft)] space-y-4">
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <PortableIdCardIllustration className="w-36 h-36 shrink-0" />
            <div className="space-y-2 text-center sm:text-left">
              <span className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full bg-[var(--card)] text-xs font-bold">
                <Compass className="w-3.5 h-3.5" /> {T('Detachable Portable ID-Card Bot', 'बाहर ले जाने वाला ID-कार्ड साथी', 'Portable ID-Card Bot')}
              </span>
              <h2 className="text-xl font-extrabold">
                {T('Outdoor Reassurance & Wayfinding', 'बाहर रास्ता भूलने पर सहायता', 'Outdoor Assistance')}
              </h2>
              <p className="text-sm opacity-90">
                {T(
                  'Clippable mini companion for outdoor walks. Provides calm reassurance, verified home info, and instant family calling.',
                  'बाहर टहलते समय साथ रखने योग्य। घबराहट होने पर शांत आवाज़, घर का पता और परिवार को कॉल की सुविधा देता है।',
                  'Bahar walk ke liye detachable mini companion. Calm voice, home card aur family call deta hai.'
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button onClick={triggerOutdoorAssistance} className="smriti-pill-btn flex-1">
              <Sparkles className="w-4 h-4" /> {T('I feel disoriented outside (Test Flow G)', 'बाहर भटकने पर मदद टेस्ट करें', 'Test Outdoor Assistance')}
            </button>
            <button
              onClick={() => onUpdateDevice({ portableDetached: !dev.portableDetached })}
              className="smriti-pill-btn ghost"
            >
              {dev.portableDetached ? T('Dock to Base', 'बेस पर लगाएँ', 'Dock') : T('Detach', 'अलग करें', 'Detach')}
            </button>
          </div>

          {outdoorAssistActive && (
            <div className="smriti-card p-4 border-2 border-[var(--main)] space-y-2.5">
              <p className="font-extrabold">
                “{T('Koi baat nahi, ghabraiye mat. Main aapke saath hoon.', 'कोई बात नहीं, घबराइए मत। मैं आपके साथ हूँ।', 'Koi baat nahi, ghabraiye mat. Main aapke saath hoon.')}”
              </p>
              <p className="text-sm">
                <strong>{T('Verified Home:', 'सत्यापित घर:', 'Verified Home:')}</strong> {state.elderlyProfile.homeAddress}
              </p>
              <div className="flex flex-wrap gap-2">
                <button onClick={onOpenSos} className="smriti-pill-btn help flex-1">
                  <PhoneCall className="w-4 h-4" /> {T('Call Family Now', 'परिवार को फ़ोन करें', 'Call Family')}
                </button>
                <button onClick={() => setOutdoorAssistActive(false)} className="smriti-pill-btn ghost">
                  {T('Close', 'बंद करें', 'Close')}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Location Transparency */}
        <div className="p-4 rounded-2xl bg-[var(--bg)] border border-[var(--soft)] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[var(--terracotta)]" />
              {T('Location Status (Consent & Transparency)', 'स्थान की स्थिति (पारदर्शिता)', 'Location Status')}
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {(['simulated_home', 'unverified', 'unavailable'] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => onUpdateDevice({ locationMode: m })}
                  className={`px-3 py-1 rounded-full text-xs font-bold border ${
                    dev.locationMode === m ? 'bg-[var(--main)] text-[var(--onmain)]' : 'border-[var(--soft)]'
                  }`}
                >
                  {m === 'simulated_home' ? 'Simulated Home' : m === 'unverified' ? 'Unverified' : 'Unavailable'}
                </button>
              ))}
            </div>
          </div>
          <p className="text-sm flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-1 text-[var(--accent)]" />
            <span>
              {dev.locationMode === 'simulated_home' && `${dev.lastKnownLocation} · ${dev.lastLocationUpdated}`}
              {dev.locationMode === 'unverified' && 'Location Unverified: Last-known beacon has not been verified recently.'}
              {dev.locationMode === 'unavailable' && 'Location Unavailable: Hardware GPS is unavailable or sharing is off.'}
            </span>
          </p>
        </div>

        {/* Connection Methods + Troubleshooting */}
        <div className="space-y-2 text-sm">
          <h3 className="font-bold">{T('Ways to connect', 'जोड़ने के तरीके', 'Jodne ke tareeke')}</h3>
          <ul className="space-y-1.5 list-none p-0 m-0">
            <li className="p-2.5 rounded-2xl border-2 border-[var(--soft)]">QR code: available</li>
            <li className="p-2.5 rounded-2xl border-2 border-[var(--soft)]">Pairing code: available</li>
            <li className="p-2.5 rounded-2xl border-2 border-[var(--soft)]">Internet: needed on both devices</li>
            <li className="p-2.5 rounded-2xl border-2 border-dashed border-[var(--soft)] opacity-75">
              Bluetooth: simulated in web demo
            </li>
          </ul>
          <button
            onClick={() => setShowTroubleshoot((v) => !v)}
            className="text-sm font-bold underline inline-flex items-center gap-1.5 pt-1"
          >
            <Wrench className="w-4 h-4" /> {T('Connection troubleshooting', 'कनेक्शन सहायता', 'Troubleshooting')}
          </button>
          {showTroubleshoot && (
            <p className="text-xs opacity-85 p-3 rounded-2xl bg-[var(--bg)] border border-[var(--soft)]">
              Ensure Smriti Companion is within range, tap "Connect New Device" to refresh the 6-digit code, or switch directly to Companion Mode on a second screen.
            </p>
          )}
        </div>
      </section>

      {/* Future Ideation Note (per prompt) */}
      <section className="smriti-card p-5 space-y-2 border-dashed">
        <span className="inline-block px-3 py-0.5 rounded-full bg-[var(--peach)] text-xs font-extrabold">
          {T('Future Vision / Ideation Only', 'भविष्य की कल्पना (प्रोटोटाइप से बाहर)', 'Future Ideation Only')}
        </span>
        <h3 className="text-lg font-extrabold">VR Memory Box & Ambient Memory Projector</h3>
        <p className="text-sm opacity-85">
          Future concept: connecting the Smriti companion to an ambient wall projector or VR Memory Box to gently recreate familiar courtyards and family gatherings. Current prototype runs entirely on phone, caregiver, and companion web screens.
        </p>
      </section>
    </div>
  );
};

/* ==================== COMPANION DEVICE MODE (Second-Screen / Dual-Column View) ==================== */

export const CompanionDeviceView: React.FC<{
  state: AppState;
  onExitToMain: () => void;
  onPairWithCode: (code: string) => void;
  onDisconnectDevice: () => void;
  onAcknowledgeRoutine: (id: string) => void;
  onOpenSos: () => void;
  onOpenMemories: () => void;
  onChangeLanguage: (l: AppState['language']) => void;
  onToggleTheme: () => void;
}> = ({
  state,
  onExitToMain,
  onPairWithCode,
  onDisconnectDevice,
  onAcknowledgeRoutine,
  onOpenSos,
  onOpenMemories,
  onChangeLanguage,
  onToggleTheme,
}) => {
  const [pairedNow, setPairedNow] = useState(state.saathiDevice.connected);
  const [codeInput, setCodeInput] = useState(state.saathiDevice.pairingCode || '');
  const [errorMsg, setErrorMsg] = useState('');
  const [botTalk, setBotTalk] = useState(
    tr(
      state.language,
      'Namaste! I am on your companion device too. How can I help?',
      'नमस्ते! अब मैं इस साथी डिवाइस पर भी हूँ। कैसे मदद करूँ?',
      'Namaste! Main is companion device par bhi hoon. Kaise madad karun?'
    )
  );

  const handlePair = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = codeInput.replace(/\D/g, '');
    if (clean.length !== 6) {
      setErrorMsg('Please enter a 6-digit pairing code (any 6 digits work in web demo).');
      return;
    }
    setErrorMsg('');
    onPairWithCode(clean);
    setPairedNow(true);
    speakText(botTalk, state.language, state.proactive.speed);
  };

  if (!pairedNow) {
    return (
      <div className="max-w-lg mx-auto p-4 pt-8 space-y-5 text-center">
        <div className="flex justify-center gap-2">
          {(['en', 'hi', 'hg'] as const).map((l) => (
            <button
              key={l}
              onClick={() => onChangeLanguage(l)}
              aria-pressed={state.language === l}
              className={`px-4 py-2 rounded-full border-2 font-bold ${
                state.language === l ? 'bg-[var(--main)] text-[var(--onmain)] border-[var(--main)]' : 'border-[var(--soft)]'
              }`}
            >
              {l === 'en' ? 'English' : l === 'hi' ? 'हिन्दी' : 'Hinglish'}
            </button>
          ))}
        </div>

        <section className="smriti-card p-6 space-y-4">
          <SmritiBot state="idle" pose="wave" />
          <h1 className="text-2xl font-extrabold">Smriti Companion</h1>
          <form onSubmit={handlePair} className="space-y-3">
            <label className="block font-bold">
              {tr(state.language, 'Enter the 6-digit pairing code', '6 अंकों का कोड लिखें', '6-digit pairing code likhein')}
            </label>
            <input
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
              placeholder="123456"
              maxLength={7}
              className="w-full text-center text-3xl font-extrabold tracking-widest min-h-[60px] rounded-full border-2 border-[var(--main)] bg-[var(--bg)]"
            />
            <button type="submit" className="smriti-pill-btn w-full text-xl">
              <RefreshCw className="w-5 h-5" /> {tr(state.language, 'Connect', 'जोड़ें', 'Connect')}
            </button>
          </form>
          {errorMsg && <p className="font-bold text-[var(--danger)]">{errorMsg}</p>}
          <button onClick={onExitToMain} className="smriti-pill-btn ghost w-full">
            {tr(state.language, 'Open the main app', 'मुख्य ऐप खोलें', 'Main app kholein')}
          </button>
        </section>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
      {/* Left: Sticky Bot Stage */}
      <div className="smriti-card p-6 text-center space-y-4 md:sticky md:top-4">
        <div className="flex items-center justify-center gap-2">
          <span className="font-bold">Smriti Companion</span>
          <span className="px-3 py-0.5 rounded-full bg-[#2f6b32] text-white text-xs font-extrabold">
            ✓ {tr(state.language, 'Connected', 'जुड़ा हुआ', 'Connected')}
          </span>
        </div>
        <SmritiBot state="speaking" pose="heart" />
        <div className="smriti-bubble">{botTalk}</div>
        <div className="flex flex-wrap gap-2 justify-center">
          <button
            onClick={() => speakText(botTalk, state.language, state.proactive.speed)}
            className="smriti-pill-btn"
          >
            <Volume2 className="w-5 h-5" /> Repeat
          </button>
          <button onClick={onOpenSos} className="smriti-pill-btn help">
            🆘 {tr(state.language, 'Need Help', 'मदद चाहिए', 'Madad Chahiye')}
          </button>
        </div>
      </div>

      {/* Right: Companion Panels */}
      <div className="space-y-4">
        <section className="smriti-card p-5 space-y-3">
          <h2 className="text-xl font-extrabold">My Memory Box</h2>
          <p className="text-sm opacity-80">{state.memories.length} memories saved by family.</p>
          <button onClick={onOpenMemories} className="smriti-pill-btn w-full">
            🖼 Open Memory Box
          </button>
        </section>

        <section className="smriti-card p-5 space-y-3">
          <h2 className="text-xl font-extrabold">Reminders</h2>
          {state.routines.slice(0, 4).map((r) => (
            <div key={r.id} className="p-3 rounded-2xl border-2 border-[var(--soft)] flex items-center justify-between gap-2">
              <div>
                <p className={`font-bold text-sm ${r.status === 'completed' ? 'line-through opacity-70' : ''}`}>
                  {state.language === 'hi' ? r.titleHi : r.title}
                </p>
                <p className="text-xs opacity-75">{r.time}</p>
              </div>
              {r.status !== 'completed' && (
                <button onClick={() => onAcknowledgeRoutine(r.id)} className="px-3 py-1 rounded-full bg-[var(--main)] text-[var(--onmain)] text-xs font-bold">
                  Done
                </button>
              )}
            </div>
          ))}
        </section>

        <section className="smriti-card p-5 space-y-3">
          <div className="flex justify-center gap-2">
            {(['en', 'hi', 'hg'] as const).map((l) => (
              <button
                key={l}
                onClick={() => onChangeLanguage(l)}
                className={`px-3 py-1.5 rounded-full border-2 text-sm font-bold ${
                  state.language === l ? 'bg-[var(--main)] text-[var(--onmain)] border-[var(--main)]' : 'border-[var(--soft)]'
                }`}
              >
                {l === 'en' ? 'English' : l === 'hi' ? 'हिन्दी' : 'Hinglish'}
              </button>
            ))}
          </div>
          <button onClick={onToggleTheme} className="smriti-pill-btn ghost w-full">
            Light / Dark
          </button>
          <button
            onClick={() => {
              setPairedNow(false);
              onDisconnectDevice();
            }}
            className="smriti-pill-btn ghost w-full"
          >
            Disconnect Device
          </button>
          <button onClick={onExitToMain} className="smriti-pill-btn w-full">
            Return to Primary App
          </button>
        </section>
      </div>
    </div>
  );
};
