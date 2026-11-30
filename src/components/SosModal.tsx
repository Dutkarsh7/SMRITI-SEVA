import React, { useEffect, useState } from 'react';
import { PhoneCall, HeartHandshake, X, ShieldCheck, Volume2 } from 'lucide-react';
import { EmergencyContact, Language } from '../types';
import { speakText, stopSpeaking } from '../utils/speech';
import { tr } from '../i18n/translations';

interface Props {
  open: boolean;
  onClose: () => void;
  language: Language;
  contacts: EmergencyContact[];
  immediateMode: boolean;
  preferredName: string;
  onLogSosEvent: (contactName: string) => void;
}

export const SosModal: React.FC<Props> = ({
  open,
  onClose,
  language,
  contacts,
  immediateMode,
  preferredName,
  onLogSosEvent,
}) => {
  const hi = language === 'hi';
  const T = (en: string, h: string, hg: string) => tr(language, en, h, hg);
  const primaryContact = contacts.find((c) => c.isPrimary) || contacts[0];
  const [stage, setStage] = useState<'confirm' | 'calling' | 'connected'>('confirm');
  const [selectedContact, setSelectedContact] = useState<EmergencyContact>(primaryContact);
  const [countdown, setCountdown] = useState<number>(10);

  useEffect(() => {
    if (!open) {
      stopSpeaking();
      return;
    }
    setSelectedContact(primaryContact);
    setCountdown(10);
    if (immediateMode) {
      triggerCall(primaryContact);
    } else {
      setStage('confirm');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, immediateMode]);

  useEffect(() => {
    if (!open || stage !== 'confirm') return;
    const id = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          triggerCall(selectedContact);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, stage, selectedContact]);

  const triggerCall = (contact: EmergencyContact) => {
    setSelectedContact(contact);
    setStage('calling');
    onLogSosEvent(contact.name);
    const msg = T(
      `Stay calm, ${preferredName}. We are alerting ${contact.name} right now. Sit comfortably — help is on the way.`,
      `चिंता न करें ${preferredName}। हम अभी ${contact.name} को सूचना भेज रहे हैं। आराम से बैठ जाएँ, आप सुरक्षित हैं।`,
      `Ghabraiye mat ${preferredName}. Abhi ${contact.name} ko alert bhej rahe hain. Aaram se baith jayein.`
    );
    speakText(msg, language, 'slow');

    window.setTimeout(() => {
      setStage('connected');
    }, 2000);
  };

  if (!open || !primaryContact) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label={T('Emergency Help', 'आपातकालीन सहायता', 'Emergency Help')}
    >
      <div className="smriti-card w-full max-w-md border-4 border-[var(--main)] shadow-2xl p-6 text-center">
        <div className="flex justify-between items-center mb-2">
          <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-[var(--peach)]">
            {T('Simulated Emergency Alert', 'सिम्युलेटेड SOS सहायता', 'Simulated Emergency Alert')}
          </span>
          <button onClick={onClose} className="p-2 rounded-full border border-[var(--soft)]" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>

        {stage === 'confirm' && (
          <div className="space-y-4 py-2">
            <div className="w-20 h-20 mx-auto rounded-full bg-[var(--peach)] flex items-center justify-center">
              <HeartHandshake className="w-10 h-10 text-[var(--danger)]" />
            </div>
            <div>
              <h2 className="text-2xl font-extrabold">
                {T('Alert your caregiver?', 'देखभाल करने वाले को बताएँ?', 'Caregiver ko batayein?')}
              </h2>
              <p className="text-lg font-extrabold text-[var(--danger)] mt-1">
                {T(`Sending automatically in ${countdown}`, `अपने आप भेजा जाएगा: ${countdown}`, `Apne aap bheja jayega: ${countdown}`)}
              </p>
            </div>

            <div className="space-y-2 text-left">
              {contacts.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setSelectedContact(c)}
                  className={`w-full p-3 rounded-2xl border-2 flex items-center justify-between cursor-pointer ${
                    selectedContact.id === c.id ? 'border-[var(--main)] bg-[var(--peach)]' : 'border-[var(--soft)]'
                  }`}
                >
                  <div>
                    <p className="font-bold">{c.name}</p>
                    <p className="text-xs opacity-75">{hi ? c.relationshipHi : c.relationship}</p>
                  </div>
                  <span className="text-xs font-bold">{c.phone}</span>
                </button>
              ))}
            </div>

            <button onClick={() => triggerCall(selectedContact)} className="smriti-pill-btn help w-full text-xl">
              <PhoneCall className="w-5 h-5" /> {T('Yes', 'हाँ', 'Haan')} — {selectedContact.name}
            </button>
            <button onClick={onClose} className="smriti-pill-btn ghost w-full text-lg">
              {T('No, I am okay', 'नहीं, मैं ठीक हूँ', 'Nahi, main theek hoon')}
            </button>
          </div>
        )}

        {(stage === 'calling' || stage === 'connected') && (
          <div className="space-y-4 py-3">
            <div className="w-22 h-22 mx-auto rounded-full bg-[var(--peach)] border-4 border-[var(--main)] flex items-center justify-center">
              <PhoneCall className="w-10 h-10 text-[var(--main)]" />
            </div>

            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#2f6b32] text-white text-xs font-bold mb-2">
                <ShieldCheck className="w-4 h-4" />
                {stage === 'calling'
                  ? T('Connecting alert…', 'कॉल और अलर्ट जा रहा है…', 'Alert bhej rahe hain…')
                  : T('Help alert sent (Simulated)', 'मदद का संदेश भेजा गया (सिम्युलेटेड)', 'Alert Sent (Simulated)')}
              </span>
              <h2 className="text-2xl font-extrabold">{selectedContact.name}</h2>
              <p className="opacity-80">{selectedContact.phone}</p>
            </div>

            <div className="p-4 rounded-2xl bg-[var(--bg)] border border-[var(--soft)] text-left space-y-1.5 text-sm">
              <p className="font-extrabold flex items-center gap-1.5">
                <Volume2 className="w-4 h-4" /> {T('Calm Reassurance', 'धीमे निर्देश', 'Calm Guidance')}
              </p>
              <p>
                {T(
                  '1. Stay seated where you are comfortable.\n2. Take one slow breath.\n3. Caregiver screen has been alerted.',
                  '1. आराम से सुरक्षित स्थान पर बैठें।\n2. एक धीमी साँस लें।\n3. परिवार की स्क्रीन पर अलर्ट भेज दिया गया है।',
                  '1. Aaram se baith jayein.\n2. Ek dheemi saans lein.\n3. Caregiver screen par alert bhej diya hai.'
                )}
              </p>
            </div>

            <div className="grid gap-2">
              <a href="tel:112" className="smriti-pill-btn help w-full no-underline">
                📞 {T('Urgent? Call 112', 'बहुत ज़रूरी? 112 पर फ़ोन करें', 'Urgent? Call 112')}
              </a>
              <button onClick={onClose} className="smriti-pill-btn w-full">
                {T('Close & Return', 'बंद करें और वापस जाएँ', 'Close')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
