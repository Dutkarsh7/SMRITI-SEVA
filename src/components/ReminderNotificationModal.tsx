import React, { useEffect } from 'react';
import { Bell, CheckCircle2, Clock, Volume2, X, ShieldAlert } from 'lucide-react';
import { Language, RoutineItem } from '../types';
import { speakText, stopSpeaking } from '../utils/speech';

interface Props {
  routine: RoutineItem | null;
  language: Language;
  autoReadAloud: boolean;
  onAcknowledge: (id: string) => void;
  onSnooze: (id: string) => void;
  onDismiss: () => void;
}

export const ReminderNotificationModal: React.FC<Props> = ({
  routine,
  language,
  autoReadAloud,
  onAcknowledge,
  onSnooze,
  onDismiss,
}) => {
  const hi = language === 'hi';

  useEffect(() => {
    if (routine && autoReadAloud) {
      const text = hi
        ? `नमस्ते, यह आपका ${routine.time} का समय है: ${routine.titleHi}। ${routine.instructionsHi}`
        : `Gentle reminder for ${routine.time}: ${routine.title}. ${routine.instructions}`;
      speakText(text, language, 'slow');
    }
    return () => stopSpeaking();
  }, [routine, autoReadAloud, hi, language]);

  if (!routine) return null;

  const isMed = routine.category === 'medication';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#4A3B32]/45 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label={hi ? 'समय की याद' : 'Gentle Reminder'}
    >
      <div className="warm-surface w-full max-w-md rounded-3xl bg-[#FFFDF9] border-2 border-[#D4A34A] shadow-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FAF0D7] text-[#7B5A1B] font-bold text-sm">
            <Bell className="w-4 h-4" />
            {routine.time}
          </span>
          <button
            onClick={onDismiss}
            className="p-2 rounded-xl bg-[#FAF6F0] text-[#4A3B32]"
            aria-label={hi ? 'बंद करें' : 'Dismiss'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <h2 className="text-2xl font-bold text-[#4A3B32] mb-2">
          {hi ? routine.titleHi : routine.title}
        </h2>
        <p className="text-lg text-[#7B6558] leading-relaxed mb-4">
          {hi ? routine.instructionsHi : routine.instructions}
        </p>

        {isMed && (
          <div className="p-3.5 rounded-2xl bg-[#FBE8DA]/70 border border-[#E8C5B0] flex items-start gap-2.5 mb-5 text-sm text-[#4A3B32]">
            <ShieldAlert className="w-5 h-5 text-[#C97A5B] shrink-0 mt-0.5" />
            <span>
              {hi
                ? 'कृपया दवाई लेने के बाद ही "मैंने कर लिया" दबाएँ।'
                : 'Please tap "Yes, I took it" only after you have actually taken your medicine.'}
            </span>
          </div>
        )}

        <button
          onClick={() =>
            speakText(
              hi
                ? `${routine.titleHi}। ${routine.instructionsHi}`
                : `${routine.title}. ${routine.instructions}`,
              language,
              'slow'
            )
          }
          className="w-full mb-4 py-3 rounded-2xl bg-[#FAF0D7] text-[#4A3B32] font-bold flex items-center justify-center gap-2 hover:bg-[#F3E4BC] transition"
        >
          <Volume2 className="w-5 h-5 text-[#B06346]" />
          <span>{hi ? 'आवाज़ में सुनें' : 'Read Aloud'}</span>
        </button>

        <div className="grid grid-cols-1 gap-3">
          <button
            onClick={() => onAcknowledge(routine.id)}
            className="w-full py-4 rounded-2xl bg-[#7D9B76] hover:bg-[#5C7A56] text-white font-bold text-lg flex items-center justify-center gap-2 shadow-sm transition"
          >
            <CheckCircle2 className="w-6 h-6" />
            <span>
              {isMed
                ? hi
                  ? 'हाँ, मैंने दवाई ले ली है'
                  : 'Yes, I took it'
                : hi
                ? 'हाँ, मैंने कर लिया'
                : 'Yes, I completed this'}
            </span>
          </button>

          <button
            onClick={() => onSnooze(routine.id)}
            className="w-full py-3.5 rounded-2xl bg-[#FBE8DA] hover:bg-[#F4D8C5] text-[#4A3B32] font-bold text-base flex items-center justify-center gap-2 transition"
          >
            <Clock className="w-5 h-5 text-[#C97A5B]" />
            <span>{hi ? '15 मिनट बाद याद दिलाएँ' : 'Remind me in 15 minutes'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
