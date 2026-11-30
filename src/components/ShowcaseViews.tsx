import React, { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { AppState, BotPose, BotState, PersonalFacts } from '../types';
import { SmritiBot } from './SmritiBot';
import { evaluateSmritiInput } from '../utils/smritiBrain';
import { tr } from '../i18n/translations';

/* ==================== COMPANION STATES GALLERY (16 States from HTML gallery.js) ==================== */

const BOT_STATES_GALLERY: {
  id: BotPose;
  botState: BotState;
  en: string;
  hi: string;
  use: string;
}[] = [
  { id: 'idle', botState: 'idle', en: 'Idle', hi: 'तैयार', use: 'Home screen' },
  { id: 'heart', botState: 'idle', en: 'Heart', hi: 'स्नेह', use: 'Welcome and favourite memories' },
  { id: 'call', botState: 'idle', en: 'Call', hi: 'फ़ोन', use: 'Calling family. Never shows a connected call.' },
  { id: 'listening', botState: 'listening', en: 'Listen', hi: 'सुनना', use: 'Voice input' },
  { id: 'idle', botState: 'thinking', en: 'Thinking', hi: 'सोचना', use: 'Finding an answer' },
  { id: 'speaking', botState: 'speaking', en: 'Speaking', hi: 'बोलना', use: 'Spoken answers' },
  { id: 'memory', botState: 'idle', en: 'Memory', hi: 'याद', use: 'Personal facts' },
  { id: 'reminder', botState: 'idle', en: 'Reminder', hi: 'रिमाइंडर', use: 'Meals and routines' },
  { id: 'medicine', botState: 'idle', en: 'Medicine', hi: 'दवा', use: 'Scheduled medicine reminder' },
  { id: 'reassure', botState: 'reassure', en: 'Reassure', hi: 'भरोसा', use: 'Worry or repeated questions' },
  { id: 'photos', botState: 'idle', en: 'Photos', hi: 'तस्वीरें', use: 'Family photographs' },
  { id: 'sleep', botState: 'idle', en: 'Sleep', hi: 'नींद', use: 'Bedtime & quiet time' },
  { id: 'happy', botState: 'idle', en: 'Completed', hi: 'पूरा', use: 'A finished activity' },
  { id: 'help', botState: 'idle', en: 'Help', hi: 'मदद', use: 'Safety and caregiver contact' },
  { id: 'paused', botState: 'paused', en: 'Paused', hi: 'रुका', use: 'All motion stops' },
  { id: 'error', botState: 'error', en: 'Retry', hi: 'फिर से', use: 'Something did not work' },
];

export const CompanionStatesGallery: React.FC<{
  language: AppState['language'];
  onBack: () => void;
}> = ({ language, onBack }) => {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const current = BOT_STATES_GALLERY[selectedIdx];

  return (
    <div className="space-y-4 pb-8">
      <button onClick={onBack} className="inline-flex items-center gap-1.5 font-bold py-2">
        <ArrowLeft className="w-5 h-5" />
        <span>{tr(language, 'Back', 'वापस', 'Wapas')}</span>
      </button>

      <section className="smriti-card p-5 space-y-4 text-center">
        <h1 className="text-2xl font-extrabold">
          {tr(language, 'Companion states', 'साथी के रूप', 'Companion states')}
        </h1>

        <div className="py-2">
          <SmritiBot state={current.botState} pose={current.id} />
        </div>

        <div className="smriti-bubble" role="status">
          {tr(language, current.en, current.hi)}: {current.use}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
          {BOT_STATES_GALLERY.map((item, idx) => (
            <button
              key={`${item.en}-${idx}`}
              onClick={() => setSelectedIdx(idx)}
              aria-pressed={selectedIdx === idx}
              className={`p-3 rounded-3xl border-2 bg-[var(--bg)] flex flex-col items-center gap-1 text-center cursor-pointer transition ${
                selectedIdx === idx ? 'border-4 border-[var(--main)]' : 'border-[var(--soft)]'
              }`}
            >
              <SmritiBot state={item.botState} pose={item.id} mini />
              <strong className="text-sm">{tr(language, item.en, item.hi)}</strong>
              <small className="text-xs opacity-75">{item.use}</small>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};

/* ==================== 15 DEMO SCENARIOS RUNNER (from HTML demo.js) ==================== */

const DEMO_FICTIONAL_FACTS: PersonalFacts = {
  preferredName: 'Mr. Sharma',
  age: '74',
  birthday: '',
  homeDescription: 'a flat near the neighbourhood park (fictional)',
  language: 'English',
  spouse: '',
  food: 'poha',
  song: 'a favourite old film song',
  hobby: 'gardening',
  medicine: '',
  appointment: '',
  water: '',
  glasses: '',
};

export const DemoScenariosView: React.FC<{
  state: AppState;
  onBack: () => void;
}> = ({ state, onBack }) => {
  const [facts, setFacts] = useState<PersonalFacts>({ ...DEMO_FICTIONAL_FACTS });
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  const runScenario = (idx: number) => {
    setActiveIdx(idx);
  };

  const getScenarioResult = (idx: number): {
    title: string;
    talk: [string, string][];
    stateLabel: string;
    dataUsed: string;
    result: string;
    pose: BotPose;
    botState: BotState;
  } => {
    const ask = (q: string, l: AppState['language'] = 'en') => {
      const r = evaluateSmritiInput(q, state, l, true, facts);
      return {
        talk: [
          ['User', q],
          ['Smriti', r.text],
        ] as [string, string][],
        stateLabel: r.convState,
        dataUsed: r.used.length ? r.used.map((d) => `${d.field} = ${d.value} (${d.source})`).join('; ') : 'none',
        pose: r.pose,
        botState: (r.pose === 'reassure' ? 'reassure' : 'speaking') as BotState,
      };
    };

    switch (idx) {
      case 0:
        return { title: 'Asks their name', ...ask('What is my name?'), result: 'Answered from the saved name.' };
      case 1:
        return {
          title: 'Asks about family',
          ...ask('Where is my daughter?'),
          result: 'Names the saved contact and offers a call. No location is claimed.',
        };
      case 2:
        return {
          title: 'Morning check-in',
          talk: [['Smriti', 'Good morning! Would you like to hear what is planned today?']],
          stateLabel: 'REMINDER_PENDING',
          dataUsed: 'Simulated clock 08:20 → trigger “greeting”',
          result: 'Proactive scheduler triggers greeting inside active hours.',
          pose: 'wave',
          botState: 'speaking',
        };
      case 3:
        return {
          title: 'Meal reminder',
          talk: [['Smriti', 'It’s time for your planned breakfast. Would you like to have it now?']],
          stateLabel: 'REMINDER_PENDING',
          dataUsed: 'none',
          result: 'Delivered. Not marked completed without confirmation.',
          pose: 'reminder',
          botState: 'speaking',
        };
      case 4:
        return {
          title: 'Snoozes a reminder',
          talk: [
            ['Smriti', 'It’s time for your planned breakfast. Would you like to have it now?'],
            ['User', 'Not now'],
            ['Smriti', 'That’s okay. I will ask again in 15 minutes.'],
          ],
          stateLabel: 'IDLE',
          dataUsed: 'none',
          result: 'Status: snoozed. Next attempt scheduled in 15 minutes.',
          pose: 'reminder',
          botState: 'idle',
        };
      case 5: {
        const a = ask('What is my name?');
        return {
          title: 'Same question twice',
          talk: [...a.talk, ...a.talk],
          stateLabel: a.stateLabel,
          dataUsed: a.dataUsed,
          result: 'Same patient answer both times — never scolds or rushes.',
          pose: 'memory',
          botState: 'speaking',
        };
      }
      case 6:
        return {
          title: 'Cannot remember a fact',
          ...ask('When is my birthday?'),
          result: 'No birthday saved in demo facts, so nothing is guessed.',
        };
      case 7:
        return {
          title: 'Feels lonely',
          ...ask('I feel lonely'),
          result: 'Offers emotional reassurance, family memories, or calling someone.',
        };
      case 8:
        return {
          title: 'Familiar activity',
          ...ask('Play my favourite song'),
          result: 'Uses the saved favourite song from Personal Facts.',
        };
      case 9:
        return {
          title: 'Reports a fall',
          ...ask('I have fallen'),
          result: 'SIMULATED: no alert is sent and nobody is called from this demo screen. In the live app, a help alert starts.',
        };
      case 10:
        return {
          title: 'Speech recognition fails',
          talk: [
            ['User', '(unclear sound)'],
            ['Smriti', 'I didn’t hear that. Please tap Record again, or type.'],
          ],
          stateLabel: 'ERROR',
          dataUsed: 'none',
          result: 'SIMULATED failure. Retry and typing fallback are offered.',
          pose: 'error',
          botState: 'error',
        };
      case 11:
        return {
          title: 'Pauses check-ins',
          talk: [
            ['User', 'Stop'],
            ['Smriti', 'Okay. Check-ins are paused.'],
          ],
          stateLabel: 'PAUSED',
          dataUsed: 'none',
          result: 'At 08:20 while paused, the proactive scheduler returns nothing.',
          pose: 'paused',
          botState: 'paused',
        };
      case 12:
        return {
          title: 'Caregiver updates a fact',
          talk: [['Caregiver', 'Saves birthday: 12 March (fictional)']],
          stateLabel: 'IDLE',
          dataUsed: 'birthday = 12 March (fictional) (Fictional demo data)',
          result: 'Demo copy updated — tap scenario 14 to read it.',
          pose: 'memory',
          botState: 'idle',
        };
      case 13:
        return {
          title: 'Reads the updated fact',
          ...ask('When is my birthday?'),
          result: facts.birthday ? 'Reads the newly saved birthday.' : 'Run scenario 13 first to add a birthday.',
        };
      default: {
        const a = ask('What is my name?', 'en');
        const b = ask('मेरा नाम क्या है?', 'hi');
        return {
          title: 'English and Hindi',
          talk: [...a.talk, ...b.talk],
          stateLabel: b.stateLabel,
          dataUsed: a.dataUsed,
          result: 'The same verified fact answered consistently in both languages.',
          pose: 'memory',
          botState: 'speaking',
        };
      }
    }
  };

  const scenarioTitles = [
    '1. Asks their name',
    '2. Asks about family',
    '3. Morning check-in',
    '4. Meal reminder',
    '5. Snoozes a reminder',
    '6. Same question twice',
    '7. Cannot remember a fact',
    '8. Feels lonely',
    '9. Familiar activity',
    '10. Reports a fall',
    '11. Speech recognition fails',
    '12. Pauses check-ins',
    '13. Caregiver updates a fact',
    '14. Reads the updated fact',
    '15. English and Hindi',
  ];

  const activeResult = activeIdx !== null ? getScenarioResult(activeIdx) : null;

  return (
    <div className="space-y-4 pb-8">
      <button onClick={onBack} className="inline-flex items-center gap-1.5 font-bold py-2">
        <ArrowLeft className="w-5 h-5" />
        <span>{tr(state.language, 'Back', 'वापस', 'Wapas')}</span>
      </button>

      <section className="smriti-card p-5 space-y-4">
        <h1 className="text-2xl font-extrabold">Demo scenarios</h1>
        <p className="rounded-2xl bg-[#e8b54a] text-[#221a05] px-4 py-2.5 font-bold text-sm">
          Fictional demonstration data (Mr. Sharma). Nothing here is saved, sent, or called.
        </p>

        <button
          onClick={() => {
            setFacts({ ...DEMO_FICTIONAL_FACTS });
            setActiveIdx(null);
          }}
          className="smriti-pill-btn ghost"
        >
          Reset demo data
        </button>

        <div className="flex flex-wrap gap-2">
          {scenarioTitles.map((title, i) => (
            <button
              key={title}
              onClick={() => {
                if (i === 12) {
                  setFacts((f) => ({ ...f, birthday: '12 March (fictional)' }));
                }
                runScenario(i);
              }}
              className={`px-4 py-2 rounded-full border-2 text-sm font-bold cursor-pointer ${
                activeIdx === i
                  ? 'bg-[var(--main)] text-[var(--onmain)] border-[var(--main)]'
                  : 'border-[var(--soft)] bg-[var(--bg)]'
              }`}
            >
              {title}
            </button>
          ))}
        </div>

        <div className="py-2">
          <SmritiBot
            state={activeResult ? activeResult.botState : 'idle'}
            pose={activeResult ? activeResult.pose : 'idle'}
          />
        </div>

        {activeResult && (
          <div className="smriti-card p-5 space-y-3" aria-live="polite">
            <h2 className="text-xl font-extrabold">
              {activeIdx! + 1}. {activeResult.title}
            </h2>
            <div className="flex flex-col gap-2">
              {activeResult.talk.map(([who, msg], idx) => (
                <p
                  key={idx}
                  className={`px-4 py-2.5 rounded-2xl max-w-[90%] font-semibold ${
                    who === 'Smriti'
                      ? 'self-start bg-[var(--soft)] text-[var(--ink)]'
                      : 'self-end bg-[var(--main)] text-[var(--onmain)]'
                  }`}
                >
                  {who}: {msg}
                </p>
              ))}
            </div>
            <p className="text-sm">
              <strong>State:</strong> {activeResult.stateLabel}
            </p>
            <p className="text-sm">
              <strong>Data used:</strong> {activeResult.dataUsed}
            </p>
            <p className="text-sm">
              <strong>Result:</strong> {activeResult.result}
            </p>
          </div>
        )}
      </section>
    </div>
  );
};
