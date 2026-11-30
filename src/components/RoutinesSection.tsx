import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Droplets,
  Pill,
  Utensils,
  Moon,
  Footprints,
  CalendarHeart,
  Sparkles,
  Volume2,
  BellRing,
  ShieldAlert,
  Plus,
  Trash2,
} from 'lucide-react';
import { AppState, RoutineCategory, RoutineItem } from '../types';
import { speakText } from '../utils/speech';
import { tr } from '../i18n/translations';

interface Props {
  state: AppState;
  onAcknowledge: (id: string) => void;
  onSnooze: (id: string) => void;
  onMarkMissed: (id: string) => void;
  onTriggerReminderModal: (id: string) => void;
  onAddRoutine: (item: RoutineItem) => void;
  onDeleteRoutine: (id: string) => void;
}

const CATEGORY_INFO: Record<
  RoutineCategory,
  { label: string; labelHi: string; icon: React.FC<{ className?: string }>; bg: string }
> = {
  medication: { label: 'Medication', labelHi: 'दवाई', icon: Pill, bg: 'bg-[#FBE8DA] text-[#B06346]' },
  water: { label: 'Water Intake', labelHi: 'पानी', icon: Droplets, bg: 'bg-[#E9F0E6] text-[#5C7A56]' },
  meals: { label: 'Meals', labelHi: 'भोजन', icon: Utensils, bg: 'bg-[#FAF0D7] text-[#8B641E]' },
  exercise: { label: 'Walk & Exercise', labelHi: 'सैर और व्यायाम', icon: Footprints, bg: 'bg-[#E9F0E6] text-[#5C7A56]' },
  sleep: { label: 'Rest & Sleep', labelHi: 'आराम और नींद', icon: Moon, bg: 'bg-[#ECE8F2] text-[#6B5B84]' },
  appointment: { label: 'Appointments', labelHi: 'अपॉइंटमेंट', icon: CalendarHeart, bg: 'bg-[#FBE8DA] text-[#B06346]' },
  personal_care: { label: 'Personal Care', labelHi: 'व्यक्तिगत देखभाल', icon: Sparkles, bg: 'bg-[#FAF0D7] text-[#8B641E]' },
};

export const RoutinesSection: React.FC<Props> = ({
  state,
  onAcknowledge,
  onSnooze,
  onMarkMissed,
  onTriggerReminderModal,
  onAddRoutine,
  onDeleteRoutine,
}) => {
  const lang = state.language;
  const hi = lang === 'hi';
  const T = (en: string, h: string, hg: string) => tr(lang, en, h, hg);

  const [filter, setFilter] = useState<'all' | RoutineCategory>('all');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<RoutineCategory>('medication');
  const [timeInput, setTimeInput] = useState('20:00');
  const [instructions, setInstructions] = useState('');

  const items =
    filter === 'all' ? state.routines : state.routines.filter((r) => r.category === filter);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const [hh, mm] = timeInput.split(':').map(Number);
    const d = new Date();
    d.setHours(hh || 20, mm || 0, 0, 0);
    const formatted = d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });

    onAddRoutine({
      id: `r-${Date.now()}`,
      title: title.trim(),
      titleHi: title.trim(),
      category,
      time: formatted,
      time24: timeInput,
      instructions: instructions.trim() || 'Saved locally in your browser.',
      instructionsHi: instructions.trim() || 'आपके ब्राउज़र में स्थानीय रूप से सहेजा गया।',
      status: 'upcoming',
      notifyCaregiverOnMiss: category === 'medication',
    });
    setTitle('');
    setInstructions('');
  };

  const statusBadge = (item: RoutineItem) => {
    if (item.status === 'completed') {
      return (
        <span className="px-3 py-1 rounded-full bg-[#E9F0E6] text-[#3F593A] text-xs font-bold">
          {hi ? `पूरा (${item.completedAt || ''})` : `Completed (${item.completedAt || ''})`}
        </span>
      );
    }
    if (item.status === 'due') {
      return (
        <span className="px-3 py-1 rounded-full bg-[#FAF0D7] text-[#7B5A1B] text-xs font-bold">
          {hi ? 'अभी का समय' : 'Due Now'}
        </span>
      );
    }
    if (item.status === 'snoozed') {
      return (
        <span className="px-3 py-1 rounded-full bg-[#FBE8DA] text-[#B06346] text-xs font-bold">
          {hi ? '15 मि. के लिए टाला गया' : 'Snoozed 15m'}
        </span>
      );
    }
    if (item.status === 'missed') {
      return (
        <span className="px-3 py-1 rounded-full bg-[#FBE8DA] border border-[#C97A5B] text-[#B06346] text-xs font-bold">
          {hi ? 'छूट गया — परिवार सूचित' : 'Missed — Caregiver Notified'}
        </span>
      );
    }
    return (
      <span className="px-3 py-1 rounded-full bg-[var(--bg)] border border-[var(--soft)] text-xs font-bold">
        {hi ? 'आगामी' : 'Upcoming'}
      </span>
    );
  };

  return (
    <div className="space-y-4 pb-8">
      <div className="smriti-card p-5 space-y-3">
        <h1 className="text-2xl sm:text-3xl font-extrabold">
          {T('Daily Routines & Medicines', 'दैनिक दिनचर्या और दवाइयाँ', 'Daily Routines & Medicines')}
        </h1>
        <p className="text-base opacity-85">
          {T(
            'Stored locally in your browser — no external API or account needed.',
            'आपके ब्राउज़र में सुरक्षित — बिना किसी बाहरी API के काम करता है।',
            'Local storage mein saved — bina API ke kaam karta hai.'
          )}
        </p>

        <div className="p-3 rounded-2xl bg-[var(--bg)] border border-[var(--soft)] flex items-start gap-2.5 text-sm">
          <ShieldAlert className="w-5 h-5 text-[var(--terracotta)] shrink-0 mt-0.5" />
          <span>
            {T(
              'Safety promise: Medications are never marked as taken unless you or your caregiver explicitly confirm.',
              'सुरक्षा नियम: जब तक आप या देखभालकर्ता स्वयं पुष्टि न करें, तब तक कोई दवाई ली गई नहीं मानी जाती।',
              'Dawai tabhi complete maani jaati hai jab aap ya caregiver khud confirm karein.'
            )}
          </span>
        </div>
      </div>

      {/* Add Medicine / Reminder Directly */}
      <details className="smriti-card p-4">
        <summary className="font-extrabold text-lg cursor-pointer flex items-center gap-2">
          <Plus className="w-5 h-5" />
          <span>{T('Add Medicine or Reminder', 'नई दवाई या रिमाइंडर जोड़ें', 'Add Medicine / Reminder')}</span>
        </summary>
        <form onSubmit={handleAdd} className="space-y-3 pt-3">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={T('e.g., Morning Vitamin Tablet', 'जैसे: सुबह की गोली', 'e.g., Morning Tablet')}
            required
            className="w-full min-h-[48px] px-4 rounded-full border-2 border-[var(--main)] bg-[var(--bg)]"
          />
          <div className="grid grid-cols-2 gap-2.5">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as RoutineCategory)}
              className="min-h-[48px] px-4 rounded-full border-2 border-[var(--main)] bg-[var(--bg)]"
            >
              <option value="medication">Medication</option>
              <option value="water">Water Intake</option>
              <option value="meals">Meals</option>
              <option value="exercise">Walk & Exercise</option>
              <option value="sleep">Rest & Sleep</option>
              <option value="appointment">Appointment</option>
              <option value="personal_care">Personal Care</option>
            </select>
            <input
              type="time"
              value={timeInput}
              onChange={(e) => setTimeInput(e.target.value)}
              className="min-h-[48px] px-4 rounded-full border-2 border-[var(--main)] bg-[var(--bg)]"
            />
          </div>
          <input
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder={T('Simple note (e.g., Take after food)', 'सरल निर्देश (जैसे: खाने के बाद लें)', 'Simple note')}
            className="w-full min-h-[48px] px-4 rounded-full border-2 border-[var(--soft)] bg-[var(--bg)]"
          />
          <button type="submit" className="smriti-pill-btn w-full">
            {T('Save Reminder', 'रिमाइंडर सहेजें', 'Save Reminder')}
          </button>
        </form>
      </details>

      {/* Category Filter */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => setFilter('all')}
          className={`px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap border-2 cursor-pointer ${
            filter === 'all' ? 'bg-[var(--main)] text-[var(--onmain)] border-[var(--main)]' : 'bg-[var(--card)] border-[var(--soft)]'
          }`}
        >
          {hi ? 'सभी' : 'All'}
        </button>
        {(Object.keys(CATEGORY_INFO) as RoutineCategory[]).map((cat) => (
          <button
            key={cat}
            onClick={() => setFilter(cat)}
            className={`px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap border-2 cursor-pointer ${
              filter === cat ? 'bg-[var(--main)] text-[var(--onmain)] border-[var(--main)]' : 'bg-[var(--card)] border-[var(--soft)]'
            }`}
          >
            {hi ? CATEGORY_INFO[cat].labelHi : CATEGORY_INFO[cat].label}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="space-y-3">
        {items.map((item) => {
          const meta = CATEGORY_INFO[item.category];
          const Icon = meta.icon;
          const isCompleted = item.status === 'completed';

          return (
            <div key={item.id} className="smriti-card p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className={`w-12 h-12 rounded-2xl ${meta.bg} flex items-center justify-center shrink-0`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold opacity-80">{item.time}</span>
                      {statusBadge(item)}
                    </div>
                    <h2 className="text-xl font-extrabold mt-1">{hi ? item.titleHi : item.title}</h2>
                    <p className="text-base opacity-80 mt-0.5">{hi ? item.instructionsHi : item.instructions}</p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() =>
                      speakText(
                        hi ? `${item.time} पर ${item.titleHi}। ${item.instructionsHi}` : `At ${item.time}: ${item.title}. ${item.instructions}`,
                        state.language,
                        state.saathiDevice.voiceSpeed
                      )
                    }
                    className="px-3.5 py-2 rounded-full bg-[var(--peach)] text-sm font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>{hi ? 'सुनें' : 'Read'}</span>
                  </button>
                  <button
                    onClick={() => onDeleteRoutine(item.id)}
                    className="p-2 rounded-full border border-[var(--soft)] text-[var(--danger)] cursor-pointer"
                    aria-label="Delete reminder"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {!isCompleted && (
                <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--soft)]">
                  <button
                    onClick={() => onAcknowledge(item.id)}
                    className="smriti-pill-btn flex-1 min-w-[160px]"
                  >
                    <CheckCircle2 className="w-5 h-5" />
                    <span>
                      {item.category === 'medication'
                        ? hi
                          ? 'हाँ, मैंने दवाई ले ली'
                          : 'Yes, I took it'
                        : hi
                        ? 'पूरा किया'
                        : 'Mark Complete'}
                    </span>
                  </button>

                  <button onClick={() => onSnooze(item.id)} className="smriti-pill-btn ghost">
                    <Clock className="w-4 h-4" />
                    <span>{hi ? '15 मिनट बाद' : 'Snooze 15m'}</span>
                  </button>

                  <button onClick={() => onTriggerReminderModal(item.id)} className="smriti-pill-btn ghost text-sm">
                    <BellRing className="w-4 h-4" />
                    <span>{hi ? 'अलर्ट देखें' : 'Alert'}</span>
                  </button>

                  {item.status !== 'missed' && (
                    <button onClick={() => onMarkMissed(item.id)} className="px-3 py-2 rounded-full border border-[var(--soft)] text-xs font-bold">
                      {hi ? 'छूटा टेस्ट' : 'Simulate Missed'}
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
