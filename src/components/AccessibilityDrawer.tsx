import React from 'react';
import { X, Type, Eye, Volume2, Sparkles, Languages, SunMoon } from 'lucide-react';
import { AccessibilitySettings, Language, TextScale } from '../types';
import { tr } from '../i18n/translations';

interface Props {
  open: boolean;
  onClose: () => void;
  settings: AccessibilitySettings;
  language: Language;
  onUpdateSettings: (patch: Partial<AccessibilitySettings>) => void;
  onChangeLanguage: (lang: Language) => void;
}

export const AccessibilityDrawer: React.FC<Props> = ({
  open,
  onClose,
  settings,
  language,
  onUpdateSettings,
  onChangeLanguage,
}) => {
  if (!open) return null;
  const hi = language === 'hi';
  const T = (en: string, h: string, hg: string) => tr(language, en, h, hg);

  const scales: { id: TextScale; label: string; labelHi: string }[] = [
    { id: 'normal', label: 'Standard', labelHi: 'सामान्य' },
    { id: 'large', label: 'Large', labelHi: 'बड़ा' },
    { id: 'xlarge', label: 'Extra Large', labelHi: 'सबसे बड़ा' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={T('Comfort and Display Settings', 'सुविधा और स्क्रीन सेटिंग्स', 'Comfort Settings')}
    >
      <div className="smriti-card w-full max-w-lg shadow-2xl p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-2xl font-extrabold">{T('Comfort & Display', 'सुविधा और स्क्रीन', 'Comfort & Display')}</h2>
            <p className="text-sm opacity-80">
              {T('Adjust language, theme, text size & voice speed', 'अपनी सुविधा के अनुसार भाषा, रंग और अक्षर चुनें', 'Bhasha, theme aur text size chunein')}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2.5 rounded-full border-2 border-[var(--soft)]"
            aria-label={T('Close', 'बंद करें', 'Close')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          {/* Language */}
          <div className="p-4 rounded-3xl bg-[var(--bg)] border border-[var(--soft)]">
            <div className="flex items-center gap-2 font-bold mb-3">
              <Languages className="w-5 h-5" />
              <span>{T('Language', 'भाषा', 'Bhasha')}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ['en', 'English'],
                  ['hi', 'हिन्दी'],
                  ['hg', 'Hinglish'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => onChangeLanguage(id)}
                  className={`py-2.5 px-2 rounded-full font-bold text-sm border-2 cursor-pointer transition ${
                    language === id
                      ? 'bg-[var(--main)] text-[var(--onmain)] border-[var(--main)]'
                      : 'border-[var(--soft)] bg-[var(--card)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Text Size */}
          <div className="p-4 rounded-3xl bg-[var(--bg)] border border-[var(--soft)]">
            <div className="flex items-center gap-2 font-bold mb-3">
              <Type className="w-5 h-5" />
              <span>{T('Text Size', 'अक्षरों का आकार', 'Text Size')}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {scales.map((s) => (
                <button
                  key={s.id}
                  onClick={() => onUpdateSettings({ textScale: s.id })}
                  className={`py-2.5 px-2 rounded-full font-bold text-sm border-2 cursor-pointer transition ${
                    settings.textScale === s.id
                      ? 'bg-[var(--main)] text-[var(--onmain)] border-[var(--main)]'
                      : 'border-[var(--soft)] bg-[var(--card)]'
                  }`}
                >
                  {hi ? s.labelHi : s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Theme + Toggles */}
          <div className="space-y-2.5">
            <button
              onClick={() => onUpdateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })}
              className="w-full flex items-center justify-between gap-4 p-4 rounded-3xl bg-[var(--bg)] border border-[var(--soft)] text-left cursor-pointer"
            >
              <div className="flex items-start gap-3">
                <SunMoon className="w-5 h-5 mt-1 shrink-0" />
                <div>
                  <p className="font-bold">{T('Light / Dark Theme', 'हल्का / गहरा रंग', 'Light / Dark Mode')}</p>
                  <p className="text-xs opacity-75">
                    {settings.theme === 'dark' ? T('Dark olive mode active', 'गहरा रंग चालू', 'Dark mode active') : T('Warm cream mode active', 'हल्का रंग चालू', 'Light mode active')}
                  </p>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full bg-[var(--main)] text-[var(--onmain)] text-xs font-bold capitalize">
                {settings.theme}
              </span>
            </button>

            {[
              {
                key: 'highContrast' as const,
                icon: Eye,
                title: T('High Contrast Mode', 'उच्च कंट्रास्ट मोड', 'High Contrast'),
                desc: T('Crisper borders and deeper text contrast', 'अक्षरों और बॉर्डर को और स्पष्ट बनाएँ', 'Crisper borders'),
              },
              {
                key: 'autoReadAloud' as const,
                icon: Volume2,
                title: T('Auto Read-Aloud Support', 'स्वतः पढ़कर सुनाना', 'Auto Read-Aloud'),
                desc: T('Automatically read reminders aloud', 'रिमाइंडर अपने आप पढ़कर सुनाएँ', 'Read reminders aloud'),
              },
              {
                key: 'reducedMotion' as const,
                icon: Sparkles,
                title: T('Reduced Motion', 'कम एनिमेशन', 'Reduced Motion'),
                desc: T('Keep animations calm and still', 'स्क्रीन पर हलचल कम रखें', 'Keep animations calm'),
              },
            ].map((item) => {
              const Icon = item.icon;
              const active = settings[item.key];
              return (
                <button
                  key={item.key}
                  onClick={() => onUpdateSettings({ [item.key]: !active })}
                  className="w-full flex items-center justify-between gap-4 p-4 rounded-3xl bg-[var(--bg)] border border-[var(--soft)] text-left cursor-pointer"
                  role="switch"
                  aria-checked={active}
                >
                  <div className="flex items-start gap-3">
                    <Icon className="w-5 h-5 mt-1 shrink-0" />
                    <div>
                      <p className="font-bold">{item.title}</p>
                      <p className="text-xs opacity-75">{item.desc}</p>
                    </div>
                  </div>
                  <div className={`w-12 h-7 rounded-full p-1 transition shrink-0 ${active ? 'bg-[var(--main)]' : 'bg-[var(--soft)]'}`}>
                    <div className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${active ? 'translate-x-5' : 'translate-x-0'}`} />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <button onClick={onClose} className="smriti-pill-btn w-full mt-5 text-lg">
          {T('Done', 'हो गया', 'Done')}
        </button>
      </div>
    </div>
  );
};
