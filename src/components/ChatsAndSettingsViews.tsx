import React, { useEffect, useState } from 'react';
import { SlidersHorizontal, RotateCcw, Sparkles, UserCheck, MessageSquarePlus } from 'lucide-react';
import { AppState, Language, PersonalFacts, ProactiveSettings } from '../types';
import { FACT_DEFINITIONS, PROACTIVE_TRIGGER_DEFS } from '../data/demoData';
import { QrCodeBox } from './QrCodeBox';
import { tr } from '../i18n/translations';

/* ==================== CHATS & HISTORY VIEW (#chats) ==================== */

export const ChatsHistoryView: React.FC<{
  state: AppState;
  currentMessages: { id: string; from: 'user' | 'smriti'; text: string }[];
  onStartNewChat: () => void;
  onGoHomeToTalk: () => void;
}> = ({ state, currentMessages, onStartNewChat, onGoHomeToTalk }) => {
  const lang = state.language;
  const T = (en: string, hi: string, hg: string) => tr(lang, en, hi, hg);

  return (
    <div className="space-y-4 pb-8">
      <section className="smriti-card p-5 space-y-3">
        <h2 className="text-2xl font-extrabold">{T('Talk to Smriti', 'स्मृति से बात करें', 'Smriti se baat karein')}</h2>
        {!state.proactive.consent.history && (
          <p className="text-sm font-bold bg-[var(--peach)] p-3 rounded-2xl border border-[var(--soft)]">
            {T(
              'Chat saving is off. Turn it on in Settings.',
              'बातचीत सेव करना बंद है। सेटिंग्स में चालू करें।',
              'Chat saving off hai. Settings mein on karein.'
            )}
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          <button onClick={onStartNewChat} className="smriti-pill-btn flex-1">
            <MessageSquarePlus className="w-5 h-5" /> {T('New chat', 'नई बातचीत', 'Nayi chat')}
          </button>
          <button onClick={onGoHomeToTalk} className="smriti-pill-btn ghost">
            {T('Speak with Smriti', 'बात करें', 'Speak')}
          </button>
        </div>

        <div className="flex flex-col gap-2 max-h-72 overflow-y-auto pt-2" aria-live="polite">
          {currentMessages.length === 0 ? (
            <p className="text-sm opacity-75">{T('No messages in this session yet.', 'इस सत्र में अभी कोई संदेश नहीं।', 'Abhi koi message nahi.')}</p>
          ) : (
            currentMessages.map((m) => (
              <p
                key={m.id}
                className={`px-4 py-2.5 rounded-2xl max-w-[88%] ${
                  m.from === 'user'
                    ? 'self-end bg-[var(--main)] text-[var(--onmain)] font-semibold'
                    : 'self-start bg-[var(--soft)] text-[var(--ink)] font-semibold'
                }`}
              >
                {m.text}
              </p>
            ))
          )}
        </div>
      </section>

      <section className="smriti-card p-5 space-y-3">
        <h2 className="text-xl font-extrabold">{T('Chat history', 'पुरानी बातचीत', 'Chat history')}</h2>
        {state.chatHistory.length === 0 ? (
          <p className="text-sm opacity-75">{T('No earlier chats yet.', 'अभी कोई पुरानी बातचीत नहीं।', 'Abhi koi purani chat nahi.')}</p>
        ) : (
          <div className="space-y-2.5">
            {state.chatHistory.map((h) => (
              <details key={h.id} className="p-3 rounded-2xl border-2 border-[var(--soft)] bg-[var(--bg)]">
                <summary className="font-bold cursor-pointer">
                  {h.at} · {h.messages[0]?.text.slice(0, 34)}
                </summary>
                <div className="flex flex-col gap-2 mt-3">
                  {h.messages.map((m) => (
                    <p
                      key={m.id}
                      className={`px-3 py-2 rounded-2xl text-sm max-w-[88%] ${
                        m.from === 'user'
                          ? 'self-end bg-[var(--main)] text-[var(--onmain)]'
                          : 'self-start bg-[var(--soft)] text-[var(--ink)]'
                      }`}
                    >
                      {m.text}
                    </p>
                  ))}
                </div>
              </details>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

/* ==================== SETTINGS VIEW (#settings) ==================== */

export const SettingsView: React.FC<{
  state: AppState;
  onChangeLanguage: (l: Language) => void;
  onToggleTheme: () => void;
  onOpenAccessibility: () => void;
  onOpenCaregiver: () => void;
  onOpenConnect: () => void;
  onOpenCompanionMode: () => void;
  onOpenMascotGallery: () => void;
  onOpenDemoScenarios: () => void;
  onSavePersonalFacts: (facts: PersonalFacts, changedKeys: (keyof PersonalFacts)[]) => void;
  onSaveProactive: (patch: Partial<ProactiveSettings>) => void;
  onRestartOnboarding: () => void;
}> = ({
  state,
  onChangeLanguage,
  onToggleTheme,
  onOpenAccessibility,
  onOpenCaregiver,
  onOpenConnect,
  onOpenCompanionMode,
  onOpenMascotGallery,
  onOpenDemoScenarios,
  onSavePersonalFacts,
  onSaveProactive,
  onRestartOnboarding,
}) => {
  const lang = state.language;
  const T = (en: string, hi: string, hg: string) => tr(lang, en, hi, hg);

  const [factsDraft, setFactsDraft] = useState<PersonalFacts>(state.personalFacts);
  const [savedNotice, setSavedNotice] = useState('');
  const [proDraft, setProDraft] = useState<ProactiveSettings>(state.proactive);

  useEffect(() => {
    setFactsDraft(state.personalFacts);
  }, [state.personalFacts]);

  useEffect(() => {
    setProDraft(state.proactive);
  }, [state.proactive]);

  const appUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}#caregiver`
      : '#caregiver';

  const handleSaveFacts = (e: React.FormEvent) => {
    e.preventDefault();
    const changed = (Object.keys(factsDraft) as (keyof PersonalFacts)[]).filter(
      (k) => factsDraft[k] !== state.personalFacts[k]
    );
    onSavePersonalFacts(factsDraft, changed);
    setSavedNotice(T('Personal facts saved', 'निजी जानकारी सेव हुई', 'Personal facts saved'));
    window.setTimeout(() => setSavedNotice(''), 2500);
  };

  const handleSaveProactive = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProactive(proDraft);
    setSavedNotice(T('Check-in settings saved', 'सेटिंग्स सेव हुईं', 'Settings saved'));
    window.setTimeout(() => setSavedNotice(''), 2500);
  };

  return (
    <div className="space-y-4 pb-8">
      {savedNotice && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl bg-[var(--nav-bg)] text-white font-bold shadow-lg">
          {savedNotice}
        </div>
      )}

      {/* Language & Theme */}
      <section className="smriti-card p-5 space-y-3">
        <h2 className="text-xl font-extrabold">{T('Language & Appearance', 'भाषा और रंग', 'Bhasha aur Theme')}</h2>
        <div className="flex flex-wrap gap-2 justify-center" role="group" aria-label="Language">
          {(['en', 'hi', 'hg'] as const).map((l) => (
            <button
              key={l}
              onClick={() => onChangeLanguage(l)}
              aria-pressed={lang === l}
              className={`min-h-[48px] px-5 rounded-full border-2 font-bold cursor-pointer ${
                lang === l ? 'bg-[var(--main)] text-[var(--onmain)] border-[var(--main)]' : 'border-[var(--soft)]'
              }`}
            >
              {l === 'en' ? 'English' : l === 'hi' ? 'हिन्दी' : 'Hinglish'}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          <button onClick={onToggleTheme} className="smriti-pill-btn ghost w-full">
            🌓 {T('Light / Dark Mode', 'हल्का / गहरा रंग', 'Light / Dark')} ({state.accessibility.theme})
          </button>
          <button onClick={onOpenAccessibility} className="smriti-pill-btn ghost w-full">
            <SlidersHorizontal className="w-4 h-4" /> {T('Text Size & High Contrast', 'अक्षर आकार और कंट्रास्ट', 'Accessibility')}
          </button>
        </div>
      </section>

      {/* Personal Facts (13 Strict Source-of-Truth Fields from HTML) */}
      <section className="smriti-card p-5">
        <details>
          <summary className="text-xl font-extrabold cursor-pointer">
            {T('Personal facts (Source of Truth)', 'निजी जानकारी', 'Personal facts')}
          </summary>
          <form onSubmit={handleSaveFacts} className="space-y-3 pt-3">
            <p className="text-sm opacity-85">
              {T(
                'Smriti answers only from what is saved here. Empty fields are never guessed. Clear a field to remove it.',
                'स्मृति सिर्फ़ यहाँ लिखी बातें बताती है। खाली जगह का अंदाज़ा नहीं लगाती।',
                'Smriti sirf yahan saved baatein batati hai. Empty fields guess nahi hoti.'
              )}
            </p>
            {FACT_DEFINITIONS.map((def) => {
              const meta = state.factMeta[def.key];
              return (
                <label key={def.key} className="block space-y-1">
                  <span className="text-sm font-bold">{tr(lang, def.en, def.hi, def.hg)}</span>
                  <input
                    value={factsDraft[def.key]}
                    onChange={(e) => setFactsDraft((d) => ({ ...d, [def.key]: e.target.value }))}
                    className="w-full min-h-[48px] px-4 rounded-full border-2 border-[var(--main)] bg-[var(--bg)]"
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
              {T('Save Personal Facts', 'सेव करें', 'Save karein')}
            </button>
          </form>
        </details>
      </section>

      {/* Consent & Proactive Check-ins */}
      <section className="smriti-card p-5">
        <details>
          <summary className="text-xl font-extrabold cursor-pointer">
            {T('Consent & Proactive Check-ins', 'अनुमति और हाल-चाल', 'Consent aur check-ins')}
          </summary>
          <form onSubmit={handleSaveProactive} className="space-y-3 pt-3">
            {(
              [
                ['voice', T('Smriti may speak aloud', 'स्मृति बोलकर बताए', 'Smriti bolkar bataye')],
                ['proactive', T('Smriti may start check-ins', 'स्मृति खुद हाल पूछे', 'Smriti khud check-in kare')],
                ['history', T('Save chat history', 'बातचीत सेव करें', 'Chat history save karein')],
                ['notify', T('Caregiver screen may see check-in results', 'देखभाल स्क्रीन नतीजे देखे', 'Caregiver results dekhe')],
              ] as const
            ).map(([k, lbl]) => (
              <label key={k} className="flex items-center gap-3 min-h-[44px] cursor-pointer">
                <input
                  type="checkbox"
                  checked={proDraft.consent[k]}
                  onChange={(e) =>
                    setProDraft((p) => ({ ...p, consent: { ...p.consent, [k]: e.target.checked } }))
                  }
                  className="w-6 h-6 accent-[var(--main)]"
                />
                <span className="font-semibold">{lbl}</span>
              </label>
            ))}

            <label className="flex items-center gap-3 min-h-[44px] cursor-pointer">
              <input
                type="checkbox"
                checked={proDraft.paused}
                onChange={(e) => setProDraft((p) => ({ ...p, paused: e.target.checked }))}
                className="w-6 h-6 accent-[var(--main)]"
              />
              <span className="font-bold">{T('Pause all check-ins', 'सभी हाल-चाल रोकें', 'Sab check-ins pause')}</span>
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs font-bold">{T('Quiet hours start', 'शांत समय शुरू', 'Quiet start')}</span>
                <input
                  type="time"
                  value={proDraft.quietStart}
                  onChange={(e) => setProDraft((p) => ({ ...p, quietStart: e.target.value }))}
                  className="mt-1 w-full min-h-[46px] px-3 rounded-full border-2 border-[var(--main)] bg-[var(--bg)]"
                />
              </label>
              <label className="block">
                <span className="text-xs font-bold">{T('Quiet hours end', 'शांत समय खत्म', 'Quiet end')}</span>
                <input
                  type="time"
                  value={proDraft.quietEnd}
                  onChange={(e) => setProDraft((p) => ({ ...p, quietEnd: e.target.value }))}
                  className="mt-1 w-full min-h-[46px] px-3 rounded-full border-2 border-[var(--main)] bg-[var(--bg)]"
                />
              </label>
            </div>

            <div className="space-y-2 pt-2">
              <p className="text-sm font-bold">{T('Proactive Check-in Schedule', 'दैनिक हाल-चाल समय', 'Check-in Schedule')}</p>
              {PROACTIVE_TRIGGER_DEFS.map((trig) => {
                const item = proDraft.items[trig.id] || { on: true, time: trig.defaultTime };
                return (
                  <div key={trig.id} className="grid grid-cols-[1fr_120px] gap-2 items-center">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={item.on}
                        onChange={(e) =>
                          setProDraft((p) => ({
                            ...p,
                            items: { ...p.items, [trig.id]: { ...item, on: e.target.checked } },
                          }))
                        }
                        className="w-5 h-5 accent-[var(--main)]"
                      />
                      <span className="text-sm font-semibold">{tr(lang, trig.en, trig.hi, trig.hg)}</span>
                    </label>
                    <input
                      type="time"
                      value={item.time}
                      onChange={(e) =>
                        setProDraft((p) => ({
                          ...p,
                          items: { ...p.items, [trig.id]: { ...item, time: e.target.value } },
                        }))
                      }
                      className="min-h-[42px] px-3 rounded-full border-2 border-[var(--soft)] bg-[var(--bg)] text-sm"
                    />
                  </div>
                );
              })}
            </div>

            <button type="submit" className="smriti-pill-btn w-full">
              {T('Save Check-in Settings', 'सेव करें', 'Save karein')}
            </button>
          </form>
        </details>
      </section>

      {/* Shortcuts to Caregiver, Mascot Gallery, Demo Scenarios, Companion */}
      <section className="smriti-card p-5 grid gap-2.5">
        <button onClick={onOpenCaregiver} className="smriti-pill-btn w-full">
          <UserCheck className="w-5 h-5" /> {T('Open Caregiver Screen (Add Memories & Routines)', 'देखभाल स्क्रीन खोलें', 'Open Caregiver Screen')}
        </button>
        <button onClick={onOpenMascotGallery} className="smriti-pill-btn ghost w-full">
          <Sparkles className="w-4 h-4" /> {T('Companion states gallery (16 expressions)', 'साथी के रूप (16 मुद्राएँ)', 'Companion states gallery')}
        </button>
        <button onClick={onOpenDemoScenarios} className="smriti-pill-btn ghost w-full">
          🎭 {T('Demo scenarios (15 interactive tests)', 'डेमो परिदृश्य (15 परीक्षण)', 'Demo scenarios (15 tests)')}
        </button>
        <button onClick={onOpenConnect} className="smriti-pill-btn ghost w-full">
          🌱 {T('Connect My Bot / Smriti Saathi', 'मेरा बॉट जोड़ें', 'Connect My Bot')}
        </button>
        <button onClick={onOpenCompanionMode} className="smriti-pill-btn ghost w-full">
          📱 {T('Use this device as the companion', 'इस डिवाइस को साथी बनाएँ', 'Use as Companion Device')}
        </button>
        <button onClick={onRestartOnboarding} className="smriti-pill-btn ghost w-full">
          <RotateCcw className="w-4 h-4" /> {T('Run Guided Onboarding Wizard', 'सेटअप विज़ार्ड फिर चलाएँ', 'Restart Onboarding')}
        </button>
      </section>

      {/* Caregiver QR Link Card */}
      <section className="smriti-card p-5 text-center space-y-3">
        <h2 className="text-xl font-extrabold">{T('Caregiver screen QR', 'देखभाल करने वाले की स्क्रीन', 'Caregiver screen QR')}</h2>
        <p className="text-sm opacity-80">
          {T('Open this on the caregiver’s device to manage memories, facts, and alerts.', 'इसे देखभाल करने वाले के फ़ोन पर खोलें।', 'Caregiver ke device par kholein.')}
        </p>
        <QrCodeBox value={appUrl} label="Caregiver Screen QR Code" />
      </section>
    </div>
  );
};
