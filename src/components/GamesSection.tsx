import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Volume2,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Music,
  Play,
  Square,
  CheckCircle2,
  BookOpen,
  Users,
  Search,
  ListOrdered,
  Shapes,
  Grid2X2,
} from 'lucide-react';
import { AppState, GameId } from '../types';
import { PersonAvatar } from './Illustrations';
import { playSoothingMelody, speakText, stopMelody, stopSpeaking } from '../utils/speech';

interface Props {
  state: AppState;
  onCompleteGame: (gameId: GameId, hintsUsed: number) => void;
  onReturnHome: () => void;
}

interface GameMeta {
  id: GameId;
  title: string;
  titleHi: string;
  desc: string;
  descHi: string;
  instruction: string;
  instructionHi: string;
  icon: React.FC<{ className?: string }>;
  bg: string;
}

const GAMES: GameMeta[] = [
  {
    id: 'memory_match',
    title: 'Memory Match',
    titleHi: 'चित्र मिलान',
    desc: 'Match pairs of familiar household objects',
    descHi: 'घर की परिचित चीज़ों के जोड़े मिलाएँ',
    instruction: 'Tap two cards to turn them over and find matching pairs at your own pace.',
    instructionHi: 'दो कार्ड पर टैप करके एक जैसी चीज़ों के जोड़े मिलाएँ। कोई जल्दबाज़ी नहीं है।',
    icon: Grid2X2,
    bg: 'bg-[#FBE8DA]',
  },
  {
    id: 'find_object',
    title: 'Find the Object',
    titleHi: 'वस्तु खोजें',
    desc: 'Spot familiar items in the sunlit verandah',
    descHi: 'धूप वाले बरामदे में परिचित वस्तुएँ खोजें',
    instruction: 'Look calmly at the cozy room picture and tap the object named at the top.',
    instructionHi: 'कमरे के सुंदर चित्र को देखें और ऊपर लिखी वस्तु को पहचानकर टैप करें।',
    icon: Search,
    bg: 'bg-[#E9F0E6]',
  },
  {
    id: 'routine_sequence',
    title: 'Routine Sequencing',
    titleHi: 'दिनचर्या क्रम',
    desc: 'Place gentle daily moments in order',
    descHi: 'दैनिक कार्यों को सही क्रम में सजाएँ',
    instruction: 'Tap the daily activities in the order they happen from morning to night.',
    instructionHi: 'सुबह से रात तक के कार्यों को सही क्रम में एक-एक करके चुनें।',
    icon: ListOrdered,
    bg: 'bg-[#FAF0D7]',
  },
  {
    id: 'odd_one_out',
    title: 'Odd One Out',
    titleHi: 'अलग पहचानें',
    desc: 'Find the item from a gentle different group',
    descHi: 'समूह से अलग वस्तु को प्यार से पहचानें',
    instruction: 'Three items belong together. Tap the one that belongs to a different group.',
    instructionHi: 'तीन चीज़ें एक जैसी हैं। जो एक अलग समूह की है, उसे चुनें।',
    icon: Shapes,
    bg: 'bg-[#FBE8DA]',
  },
  {
    id: 'familiar_faces',
    title: 'Familiar Faces',
    titleHi: 'अपने चेहरे',
    desc: 'Reconnect with loved ones from your family',
    descHi: 'अपने परिवार के प्रिय चेहरों को पहचानें',
    instruction: 'Look at the friendly portrait and clue, then choose who it is.',
    instructionHi: 'परिवार की तस्वीर और संकेत देखें, फिर सही नाम चुनें।',
    icon: Users,
    bg: 'bg-[#E9F0E6]',
  },
  {
    id: 'music_memories',
    title: 'Music & Memories',
    titleHi: 'संगीत और यादें',
    desc: 'Listen to soothing tunes and associated stories',
    descHi: 'मधुर धुनें सुनें और उनसे जुड़ी यादें ताज़ा करें',
    instruction: 'Tap Play to listen to a gentle tune and read the warm memory paired with it.',
    instructionHi: 'मीठी धुन सुनने के लिए चलाएँ पर दबाएँ और उससे जुड़ी प्यारी याद पढ़ें।',
    icon: Music,
    bg: 'bg-[#FAF0D7]',
  },
  {
    id: 'story_recall',
    title: 'Story Recall',
    titleHi: 'कहानी याद करें',
    desc: 'Enjoy personal family stories & gentle prompts',
    descHi: 'परिवार की कहानियाँ सुनें और मीठी बातें याद करें',
    instruction: 'Read or listen to a short family memory, then answer a friendly reflection.',
    instructionHi: 'परिवार की एक छोटी कहानी सुनें, फिर उससे जुड़ा सरल प्रश्न चुनें।',
    icon: BookOpen,
    bg: 'bg-[#FBE8DA]',
  },
];

export const GamesSection: React.FC<Props> = ({ state, onCompleteGame, onReturnHome }) => {
  const hi = state.language === 'hi';
  const [activeGameId, setActiveGameId] = useState<GameId | null>(null);
  const [completedBanner, setCompletedBanner] = useState<string | null>(null);
  const [hintsUsed, setHintsUsed] = useState<number>(0);

  useEffect(() => {
    return () => {
      stopSpeaking();
      stopMelody();
    };
  }, []);

  const activeMeta = GAMES.find((g) => g.id === activeGameId) || null;
  const activeProgress = activeGameId ? state.gameProgress[activeGameId] : null;

  const handleFinish = (gameId: GameId, customMessage?: string) => {
    onCompleteGame(gameId, hintsUsed);
    const msg =
      customMessage ||
      (hi
        ? 'वाह! आपने बहुत शांति और प्यार से यह गतिविधि पूरी की।'
        : 'Wonderful! You completed this activity calmly and warmly.');
    setCompletedBanner(msg);
    speakText(msg, state.language, state.saathiDevice.voiceSpeed);
  };

  const openGame = (id: GameId) => {
    stopSpeaking();
    stopMelody();
    setHintsUsed(0);
    setCompletedBanner(null);
    setActiveGameId(id);
  };

  if (!activeMeta || !activeProgress) {
    return (
      <div className="space-y-5 pb-8">
        <div className="warm-surface rounded-3xl bg-gradient-to-r from-[#E9F0E6] to-[#FAF0D7] border border-[#D4DEC9] p-5 sm:p-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#4A3B32]">
            {hi ? 'याददाश्त और आनंद के खेल' : 'Memory & Joy Activities'}
          </h1>
          <p className="text-base text-[#6A5549] mt-1">
            {hi
              ? 'कोई टाइमर नहीं, कोई गलत अंक नहीं — अपनी पसंद से खेलें और मुस्कुराएँ।'
              : 'No timers, no red marks, and no clinical scores — just warm, gentle engagement.'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {GAMES.map((g) => {
            const Icon = g.icon;
            const prog = state.gameProgress[g.id];
            return (
              <button
                key={g.id}
                onClick={() => openGame(g.id)}
                className="warm-surface rounded-3xl bg-[#FFFDF9] border border-[#E8D9CA] hover:border-[#C97A5B] p-5 text-left transition shadow-xs flex items-start gap-4"
              >
                <div className={`w-14 h-14 rounded-2xl ${g.bg} text-[#4A3B32] flex items-center justify-center shrink-0`}>
                  <Icon className="w-7 h-7" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg font-bold text-[#4A3B32]">{hi ? g.titleHi : g.title}</h2>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#FAF6F0] border border-[#E2D3C5] text-xs font-bold text-[#7B6558]">
                      {hi ? `स्तर ${prog.level}/5` : `Comfort ${prog.level}/5`}
                    </span>
                  </div>
                  <p className="text-sm text-[#7B6558] mt-1">{hi ? g.descHi : g.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-8">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={() => {
            stopSpeaking();
            stopMelody();
            setActiveGameId(null);
          }}
          className="px-4 py-2.5 rounded-2xl bg-[#FFFDF9] border border-[#E2D3C5] font-bold text-[#4A3B32] flex items-center gap-2"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>{hi ? 'सभी खेल' : 'All Games'}</span>
        </button>

        <div className="flex items-center gap-2">
          <span className="px-3.5 py-1.5 rounded-full bg-[#FAF0D7] text-[#6B4E1B] text-xs font-bold">
            {hi ? `आराम स्तर ${activeProgress.level} / 5` : `Comfort Level ${activeProgress.level} / 5`}
          </span>
          <button
            onClick={() =>
              speakText(hi ? activeMeta.instructionHi : activeMeta.instruction, state.language, state.saathiDevice.voiceSpeed)
            }
            className="px-3.5 py-2 rounded-2xl bg-[#E9F0E6] text-[#3F593A] text-sm font-bold flex items-center gap-1.5"
          >
            <Volume2 className="w-4 h-4" />
            <span>{hi ? 'निर्देश सुनें' : 'Read Instructions'}</span>
          </button>
        </div>
      </div>

      {/* Instructions Card */}
      <div className="warm-surface rounded-3xl bg-[#FFFDF9] border border-[#E8D9CA] p-5">
        <h1 className="text-2xl font-bold text-[#4A3B32]">{hi ? activeMeta.titleHi : activeMeta.title}</h1>
        <p className="text-base text-[#7B6558] mt-1">{hi ? activeMeta.instructionHi : activeMeta.instruction}</p>
      </div>

      {/* Completion Celebration Banner */}
      {completedBanner && (
        <div className="rounded-3xl bg-[#E9F0E6] border-2 border-[#7D9B76] p-6 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-full bg-[#7D9B76] text-white flex items-center justify-center">
            <Sparkles className="w-8 h-8" />
          </div>
          <p className="text-xl font-bold text-[#3F593A]">{completedBanner}</p>
          <p className="text-sm text-[#556E50]">
            {hi
              ? 'यह स्तर आपकी सहजता के अनुसार अपने आप धीरे-धीरे समायोजित होता है।'
              : 'Difficulty levels (1–5) adjust gently based on comfort and engagement, never as a medical test.'}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              onClick={() => openGame(activeGameId!)}
              className="px-5 py-3 rounded-2xl bg-white border border-[#CFE0CA] font-bold text-[#3F593A] flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{hi ? 'फिर से खेलें' : 'Play Again'}</span>
            </button>
            <button
              onClick={onReturnHome}
              className="px-5 py-3 rounded-2xl bg-[#4A3B32] text-white font-bold"
            >
              {hi ? 'होम पर वापस' : 'Return Home'}
            </button>
          </div>
        </div>
      )}

      {/* Render the selected Game */}
      {activeGameId === 'memory_match' && (
        <MemoryMatchGame
          hi={hi}
          level={activeProgress.level}
          onUseHint={() => setHintsUsed((h) => h + 1)}
          onComplete={() => handleFinish('memory_match')}
        />
      )}
      {activeGameId === 'find_object' && (
        <FindObjectGame
          hi={hi}
          level={activeProgress.level}
          onUseHint={() => setHintsUsed((h) => h + 1)}
          onComplete={() => handleFinish('find_object')}
        />
      )}
      {activeGameId === 'routine_sequence' && (
        <RoutineSequenceGame
          hi={hi}
          onUseHint={() => setHintsUsed((h) => h + 1)}
          onComplete={() => handleFinish('routine_sequence')}
        />
      )}
      {activeGameId === 'odd_one_out' && (
        <OddOneOutGame
          hi={hi}
          onUseHint={() => setHintsUsed((h) => h + 1)}
          onComplete={() => handleFinish('odd_one_out')}
        />
      )}
      {activeGameId === 'familiar_faces' && (
        <FamiliarFacesGame
          state={state}
          onUseHint={() => setHintsUsed((h) => h + 1)}
          onComplete={() => handleFinish('familiar_faces')}
        />
      )}
      {activeGameId === 'music_memories' && (
        <MusicMemoriesGame
          state={state}
          onComplete={() => handleFinish('music_memories')}
        />
      )}
      {activeGameId === 'story_recall' && (
        <StoryRecallGame
          state={state}
          onUseHint={() => setHintsUsed((h) => h + 1)}
          onComplete={() => handleFinish('story_recall')}
        />
      )}
    </div>
  );
};

/* ---------------- 1. MEMORY MATCH ---------------- */
const MATCH_ITEMS = [
  { id: 'tea', emoji: '🍵', label: 'Chai Cup', labelHi: 'चाय का कप' },
  { id: 'tulsi', emoji: '🌿', label: 'Tulsi Plant', labelHi: 'तुलसी का पौधा' },
  { id: 'mango', emoji: '🥭', label: 'Sweet Mango', labelHi: 'मीठा आम' },
  { id: 'flower', emoji: '🌼', label: 'Marigold', labelHi: 'गेंदे का फूल' },
  { id: 'diya', emoji: '🪔', label: 'Warm Diya', labelHi: 'मिट्टी का दीया' },
  { id: 'glasses', emoji: '👓', label: 'Spectacles', labelHi: 'चश्मा' },
];

const MemoryMatchGame: React.FC<{
  hi: boolean;
  level: number;
  onUseHint: () => void;
  onComplete: () => void;
}> = ({ hi, level, onUseHint, onComplete }) => {
  const pairCount = Math.min(6, Math.max(3, level + 2));
  const createDeck = () => {
    const chosen = MATCH_ITEMS.slice(0, pairCount);
    const doubled = [...chosen, ...chosen].map((item, idx) => ({ ...item, uid: `${item.id}-${idx}` }));
    return doubled.sort(() => Math.random() - 0.5);
  };

  const [cards, setCards] = useState(createDeck);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const [hintText, setHintText] = useState<string>('');

  const handleFlip = (index: number) => {
    if (flipped.length === 2 || flipped.includes(index) || matched.includes(cards[index].id)) return;
    const nextFlipped = [...flipped, index];
    setFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      const [a, b] = nextFlipped;
      if (cards[a].id === cards[b].id) {
        const nextMatched = [...matched, cards[a].id];
        setMatched(nextMatched);
        setFlipped([]);
        setHintText(hi ? 'बहुत सुंदर जोड़ी मिली!' : 'Lovely match!');
        if (nextMatched.length === pairCount) {
          onComplete();
        }
      } else {
        window.setTimeout(() => setFlipped([]), 900);
      }
    }
  };

  const showHint = () => {
    onUseHint();
    const unfound = cards.find((c) => !matched.includes(c.id));
    if (unfound) {
      setHintText(
        hi
          ? `संकेत: "${unfound.labelHi}" (${unfound.emoji}) का जोड़ा खोजें।`
          : `Gentle hint: Look for the pair of "${unfound.label}" (${unfound.emoji}).`
      );
    }
  };

  return (
    <div className="warm-surface rounded-3xl bg-[#FFFDF9] border border-[#E8D9CA] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-bold text-[#4A3B32]">
          {hi ? `मिले जोड़े: ${matched.length} / ${pairCount}` : `Pairs found: ${matched.length} of ${pairCount}`}
        </span>
        <div className="flex gap-2">
          <button
            onClick={showHint}
            className="px-3.5 py-2 rounded-xl bg-[#FAF0D7] text-[#6B4E1B] font-bold text-sm flex items-center gap-1.5"
          >
            <Lightbulb className="w-4 h-4" />
            <span>{hi ? 'संकेत' : 'Hint'}</span>
          </button>
          <button
            onClick={() => {
              setCards(createDeck());
              setFlipped([]);
              setMatched([]);
              setHintText('');
            }}
            className="px-3.5 py-2 rounded-xl bg-[#FAF6F0] border border-[#DFD1C3] font-bold text-sm flex items-center gap-1.5"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{hi ? 'नया खेल' : 'Reset'}</span>
          </button>
        </div>
      </div>

      {hintText && (
        <div className="p-3 rounded-2xl bg-[#FAF0D7]/70 text-[#4A3B32] font-semibold text-sm">{hintText}</div>
      )}

      <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
        {cards.map((card, idx) => {
          const isOpen = flipped.includes(idx) || matched.includes(card.id);
          return (
            <button
              key={card.uid}
              onClick={() => handleFlip(idx)}
              className={`h-24 sm:h-28 rounded-2xl border-2 flex flex-col items-center justify-center transition ${
                matched.includes(card.id)
                  ? 'bg-[#E9F0E6] border-[#7D9B76]'
                  : isOpen
                  ? 'bg-[#FBE8DA] border-[#C97A5B]'
                  : 'bg-[#FAF6F0] border-[#DECFC0] hover:border-[#C97A5B]'
              }`}
            >
              {isOpen ? (
                <>
                  <span className="text-3xl">{card.emoji}</span>
                  <span className="text-xs font-bold text-[#4A3B32] mt-1">{hi ? card.labelHi : card.label}</span>
                </>
              ) : (
                <span className="text-2xl text-[#C97A5B] font-bold">✿</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

/* ---------------- 2. FIND THE OBJECT ---------------- */
const SCENE_TARGETS = [
  { id: 'teacup', name: 'Brass Tea Cup', nameHi: 'चाय का कप', hint: 'On the center wooden table', hintHi: 'बीच की लकड़ी की मेज़ पर' },
  { id: 'tulsi', name: 'Tulsi Plant', nameHi: 'तुलसी का गमला', hint: 'Near the left sunny window', hintHi: 'बाईं ओर धूप वाली खिड़की के पास' },
  { id: 'spectacles', name: 'Reading Glasses', nameHi: 'चश्मा', hint: 'Resting near the cushioned chair', hintHi: 'आरामकुर्सी के पास रखा है' },
];

const FindObjectGame: React.FC<{
  hi: boolean;
  level: number;
  onUseHint: () => void;
  onComplete: () => void;
}> = ({ hi, onUseHint, onComplete }) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [feedback, setFeedback] = useState('');
  const target = SCENE_TARGETS[stepIdx];

  const handleTap = (id: string) => {
    if (id === target.id) {
      setFeedback(hi ? 'शाबाश! आपने बिल्कुल सही पहचाना।' : 'Wonderful! You spotted it right away.');
      if (stepIdx + 1 >= SCENE_TARGETS.length) {
        onComplete();
      } else {
        window.setTimeout(() => {
          setStepIdx((s) => s + 1);
          setFeedback('');
        }, 900);
      }
    } else {
      setFeedback(hi ? 'यह दूसरी प्यारी चीज़ है — एक बार और देखें।' : 'That is a nice object too — take another calm look.');
    }
  };

  return (
    <div className="warm-surface rounded-3xl bg-[#FFFDF9] border border-[#E8D9CA] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="px-4 py-2 rounded-2xl bg-[#FAF0D7] font-bold text-[#4A3B32] text-lg">
          {hi ? `खोजें: ${target.nameHi}` : `Find: ${target.name}`}
        </div>
        <button
          onClick={() => {
            onUseHint();
            setFeedback(hi ? `संकेत: ${target.hintHi}` : `Hint: ${target.hint}`);
          }}
          className="px-3.5 py-2 rounded-xl bg-[#E9F0E6] text-[#3F593A] font-bold text-sm flex items-center gap-1.5"
        >
          <Lightbulb className="w-4 h-4" />
          <span>{hi ? 'संकेत लें' : 'Hint'}</span>
        </button>
      </div>

      {feedback && <p className="text-base font-bold text-[#5C7A56]">{feedback}</p>}

      {/* Warm interactive SVG scene */}
      <svg viewBox="0 0 400 240" className="w-full rounded-2xl border border-[#E2D3C5] bg-[#FAF6F0]">
        <rect width="400" height="175" fill="#FBE8DA" fillOpacity="0.45" />
        <rect y="175" width="400" height="65" fill="#DFC3AD" />
        {/* Window */}
        <rect x="28" y="24" width="90" height="86" rx="10" fill="#FAF0D7" stroke="#8B634B" strokeWidth="4" />
        {/* Tulsi Pot (clickable) */}
        <g onClick={() => handleTap('tulsi')} className="cursor-pointer">
          <rect x="48" y="136" width="38" height="44" rx="5" fill="#C97A5B" />
          <path d="M67 136V96M67 116C52 110 50 96 63 96M67 112C82 106 84 92 71 92" stroke="#5C7A56" strokeWidth="5" strokeLinecap="round" fill="none" />
          <circle cx="67" cy="116" r="28" fill="transparent" />
        </g>

        {/* Wooden Table & Brass Tea Cup (clickable) */}
        <rect x="148" y="154" width="104" height="14" rx="5" fill="#8B634B" />
        <rect x="164" y="168" width="10" height="32" fill="#8B634B" />
        <rect x="226" y="168" width="10" height="32" fill="#8B634B" />
        <g onClick={() => handleTap('teacup')} className="cursor-pointer">
          <rect x="184" y="126" width="32" height="28" rx="6" fill="#D4A34A" stroke="#7B5A1B" strokeWidth="2" />
          <path d="M216 133C224 133 224 147 216 147" stroke="#7B5A1B" strokeWidth="3" fill="none" />
          <circle cx="200" cy="140" r="26" fill="transparent" />
        </g>

        {/* Armchair & Spectacles (clickable) */}
        <rect x="285" y="108" width="84" height="68" rx="18" fill="#7D9B76" />
        <rect x="296" y="142" width="62" height="24" rx="10" fill="#E9F0E6" />
        <g onClick={() => handleTap('spectacles')} className="cursor-pointer">
          <circle cx="316" cy="154" r="8" stroke="#4A3B32" strokeWidth="3" fill="#FFFDF9" />
          <circle cx="338" cy="154" r="8" stroke="#4A3B32" strokeWidth="3" fill="#FFFDF9" />
          <line x1="324" y1="154" x2="330" y2="154" stroke="#4A3B32" strokeWidth="3" />
          <circle cx="327" cy="154" r="26" fill="transparent" />
        </g>
      </svg>
    </div>
  );
};

/* ---------------- 3. ROUTINE SEQUENCING ---------------- */
const SEQUENCE_STEPS = [
  { id: '1', label: 'Wake up & Morning Water', labelHi: 'सुबह उठना और गुनगुना पानी', order: 1 },
  { id: '2', label: 'Breakfast & Morning Tablet', labelHi: 'नाश्ता और सुबह की गोली', order: 2 },
  { id: '3', label: 'Evening Chai & Family Chat', labelHi: 'शाम की चाय और परिवार से बात', order: 3 },
  { id: '4', label: 'Dinner & Peaceful Sleep', labelHi: 'रात का भोजन और आरामदायक नींद', order: 4 },
];

const RoutineSequenceGame: React.FC<{
  hi: boolean;
  onUseHint: () => void;
  onComplete: () => void;
}> = ({ hi, onUseHint, onComplete }) => {
  const [pool, setPool] = useState(() => [...SEQUENCE_STEPS].sort(() => Math.random() - 0.5));
  const [picked, setPicked] = useState<typeof SEQUENCE_STEPS>([]);
  const [note, setNote] = useState('');

  const pickStep = (item: (typeof SEQUENCE_STEPS)[number]) => {
    const expectedOrder = picked.length + 1;
    if (item.order === expectedOrder) {
      const nextPicked = [...picked, item];
      setPicked(nextPicked);
      setPool((p) => p.filter((x) => x.id !== item.id));
      setNote(hi ? 'बिल्कुल सही क्रम!' : 'That fits right in order!');
      if (nextPicked.length === SEQUENCE_STEPS.length) {
        onComplete();
      }
    } else {
      setNote(hi ? 'सोचिए — इससे पहले दिन में क्या होता है?' : 'Let us think gently — what usually happens earlier in the day?');
    }
  };

  return (
    <div className="warm-surface rounded-3xl bg-[#FFFDF9] border border-[#E8D9CA] p-5 space-y-4">
      <div className="flex justify-between items-center">
        <span className="font-bold text-[#4A3B32]">
          {hi ? 'चयनित क्रम:' : 'Your Daily Order:'} ({picked.length}/{SEQUENCE_STEPS.length})
        </span>
        <button
          onClick={() => {
            onUseHint();
            const next = SEQUENCE_STEPS[picked.length];
            if (next) {
              setNote(hi ? `संकेत: अगला कदम "${next.labelHi}" है।` : `Hint: Next is "${next.label}".`);
            }
          }}
          className="px-3.5 py-2 rounded-xl bg-[#FAF0D7] text-[#6B4E1B] font-bold text-sm flex items-center gap-1.5"
        >
          <Lightbulb className="w-4 h-4" />
          <span>{hi ? 'संकेत' : 'Hint'}</span>
        </button>
      </div>

      {note && <p className="text-sm font-bold text-[#5C7A56]">{note}</p>}

      {picked.length > 0 && (
        <div className="space-y-2">
          {picked.map((p, idx) => (
            <div key={p.id} className="p-3.5 rounded-2xl bg-[#E9F0E6] border border-[#CFE0CA] font-bold text-[#3F593A] flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5" />
              <span>{idx + 1}. {hi ? p.labelHi : p.label}</span>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {pool.map((item) => (
          <button
            key={item.id}
            onClick={() => pickStep(item)}
            className="p-4 rounded-2xl bg-[#FAF6F0] border-2 border-[#DECFC0] hover:border-[#C97A5B] text-left font-bold text-[#4A3B32] transition"
          >
            {hi ? item.labelHi : item.label}
          </button>
        ))}
      </div>
    </div>
  );
};

/* ---------------- 4. ODD ONE OUT ---------------- */
const ODD_ROUNDS = [
  {
    prompt: 'Which one is NOT a fruit?',
    promptHi: 'इनमें से कौन फल नहीं है?',
    hint: 'Three of them grow as sweet fruits!',
    hintHi: 'तीन चीज़ें मीठे फल हैं, और एक फूल है!',
    items: [
      { id: 'mango', emoji: '🥭', label: 'Mango', labelHi: 'आम', odd: false },
      { id: 'banana', emoji: '🍌', label: 'Banana', labelHi: 'केला', odd: false },
      { id: 'apple', emoji: '🍎', label: 'Apple', labelHi: 'सेब', odd: false },
      { id: 'flower', emoji: '🌼', label: 'Marigold', labelHi: 'गेंदा', odd: true },
    ],
  },
  {
    prompt: 'Which one do we wear, rather than drink?',
    promptHi: 'इनमें से क्या पहना जाता है (पिया नहीं जाता)?',
    hint: 'Look for something that helps us see clearly.',
    hintHi: 'वह चुनें जो देखने में मदद करता है।',
    items: [
      { id: 'tea', emoji: '🍵', label: 'Chai', labelHi: 'चाय', odd: false },
      { id: 'water', emoji: '🥛', label: 'Milk', labelHi: 'दूध', odd: false },
      { id: 'glasses', emoji: '👓', label: 'Spectacles', labelHi: 'चश्मा', odd: true },
      { id: 'juice', emoji: '🧃', label: 'Juice', labelHi: 'रस', odd: false },
    ],
  },
];

const OddOneOutGame: React.FC<{
  hi: boolean;
  onUseHint: () => void;
  onComplete: () => void;
}> = ({ hi, onUseHint, onComplete }) => {
  const [roundIdx, setRoundIdx] = useState(0);
  const [msg, setMsg] = useState('');
  const round = ODD_ROUNDS[roundIdx];

  const handleChoose = (odd: boolean) => {
    if (odd) {
      setMsg(hi ? 'बहुत बढ़िया! आपने बिल्कुल सही पहचाना।' : 'Lovely! You found it right away.');
      if (roundIdx + 1 >= ODD_ROUNDS.length) {
        onComplete();
      } else {
        window.setTimeout(() => {
          setRoundIdx((r) => r + 1);
          setMsg('');
        }, 900);
      }
    } else {
      setMsg(hi ? 'कोई बात नहीं — एक बार फिर आराम से देखें।' : 'No worries at all — take another gentle look.');
    }
  };

  return (
    <div className="warm-surface rounded-3xl bg-[#FFFDF9] border border-[#E8D9CA] p-5 space-y-4">
      <div className="flex flex-wrap justify-between items-center gap-2">
        <h2 className="text-xl font-bold text-[#4A3B32]">{hi ? round.promptHi : round.prompt}</h2>
        <button
          onClick={() => {
            onUseHint();
            setMsg(hi ? round.hintHi : round.hint);
          }}
          className="px-3.5 py-2 rounded-xl bg-[#FAF0D7] text-[#6B4E1B] font-bold text-sm flex items-center gap-1.5"
        >
          <Lightbulb className="w-4 h-4" />
          <span>{hi ? 'संकेत' : 'Hint'}</span>
        </button>
      </div>

      {msg && <p className="text-base font-bold text-[#5C7A56]">{msg}</p>}

      <div className="grid grid-cols-2 gap-4">
        {round.items.map((it) => (
          <button
            key={it.id}
            onClick={() => handleChoose(it.odd)}
            className="p-6 rounded-2xl bg-[#FAF6F0] border-2 border-[#DECFC0] hover:border-[#C97A5B] flex flex-col items-center gap-2 transition"
          >
            <span className="text-4xl">{it.emoji}</span>
            <span className="text-lg font-bold text-[#4A3B32]">{hi ? it.labelHi : it.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

/* ---------------- 5. FAMILIAR FACES ---------------- */
const FamiliarFacesGame: React.FC<{
  state: AppState;
  onUseHint: () => void;
  onComplete: () => void;
}> = ({ state, onUseHint, onComplete }) => {
  const hi = state.language === 'hi';
  const people = state.familiarPeople;
  const [idx, setIdx] = useState(0);
  const [note, setNote] = useState('');
  const current = people[idx % people.length];

  const handleSelect = (personId: string) => {
    if (personId === current.id) {
      speakText(hi ? current.voiceGreetingHi : current.voiceGreeting, state.language, state.saathiDevice.voiceSpeed);
      setNote(hi ? `हाँ! यह ${current.name} हैं — ${current.relationshipHi}।` : `Yes! That is ${current.name} — ${current.relationship}.`);
      if (idx + 1 >= Math.min(3, people.length)) {
        onComplete();
      } else {
        window.setTimeout(() => {
          setIdx((i) => i + 1);
          setNote('');
        }, 1600);
      }
    } else {
      setNote(hi ? 'संकेत पढ़ें और फिर से चुनें।' : 'Read the warm clue and try again.');
    }
  };

  return (
    <div className="warm-surface rounded-3xl bg-[#FFFDF9] border border-[#E8D9CA] p-5 space-y-5">
      <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-2xl bg-[#FAF6F0]">
        <PersonAvatar type={current.avatarType} photoUrl={current.photoUrl} name={current.name} className="w-24 h-24" />
        <div className="space-y-1 text-center sm:text-left">
          <span className="text-xs font-bold uppercase text-[#C97A5B]">
            {hi ? 'परिवार की पहचान' : 'Family Clue'}
          </span>
          <p className="text-lg font-bold text-[#4A3B32]">{hi ? current.descriptionHi : current.description}</p>
          <button
            onClick={() => {
              onUseHint();
              setNote(hi ? `संकेत: यह ${current.relationshipHi} हैं।` : `Hint: They are ${current.relationship}.`);
            }}
            className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAF0D7] text-[#6B4E1B] text-xs font-bold"
          >
            <Lightbulb className="w-3.5 h-3.5" />
            <span>{hi ? 'रिश्ते का संकेत' : 'Relationship Hint'}</span>
          </button>
        </div>
      </div>

      {note && <p className="text-base font-bold text-[#5C7A56]">{note}</p>}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {people.map((p) => (
          <button
            key={p.id}
            onClick={() => handleSelect(p.id)}
            className="p-4 rounded-2xl bg-[#FAF6F0] border-2 border-[#DECFC0] hover:border-[#7D9B76] text-left font-bold text-lg text-[#4A3B32]"
          >
            {p.name}
          </button>
        ))}
      </div>
    </div>
  );
};

/* ---------------- 6. MUSIC & MEMORIES ---------------- */
const TRACKS = [
  {
    id: 'evening_chime',
    title: 'Lag Ja Gale — Evening Verandah Melody',
    titleHi: 'लग जा गले — शाम की मधुर धुन',
    memory: 'You often hummed this while watering the jasmine plants before sunset.',
    memoryHi: 'शाम ढलने से पहले मोगरे के पौधों को पानी देते समय आप अक्सर यह धुन गुनगुनाती थीं।',
    prompt: 'How does this peaceful melody make you feel?',
    promptHi: 'यह शांत धुन सुनकर आपको कैसा महसूस होता है?',
  },
  {
    id: 'yaman',
    title: 'Raag Yaman — Aarav’s Flute Practice',
    titleHi: 'राग यमन — आरव की बाँसुरी धुन',
    memory: 'Aarav learned this soothing tune from your Sunday afternoon singing.',
    memoryHi: 'आरव ने रविवार की दोपहर आपसे यह मीठी धुन सीखी थी।',
    prompt: 'Would you like to hum along softly?',
    promptHi: 'क्या आप इसे धीरे-धीरे साथ गुनगुनाना चाहेंगी?',
  },
];

const MusicMemoriesGame: React.FC<{
  state: AppState;
  onComplete: () => void;
}> = ({ state, onComplete }) => {
  const hi = state.language === 'hi';
  const [playingId, setPlayingId] = useState<string | null>(null);

  const togglePlay = (id: string) => {
    if (playingId === id) {
      stopMelody();
      setPlayingId(null);
    } else {
      setPlayingId(id);
      playSoothingMelody(id, () => setPlayingId(null));
    }
  };

  return (
    <div className="space-y-4">
      {TRACKS.map((track) => {
        const isPlaying = playingId === track.id;
        return (
          <div key={track.id} className="warm-surface rounded-3xl bg-[#FFFDF9] border border-[#E8D9CA] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-xl font-bold text-[#4A3B32]">{hi ? track.titleHi : track.title}</h3>
                <p className="text-base text-[#7B6558] mt-1">{hi ? track.memoryHi : track.memory}</p>
              </div>
              <button
                onClick={() => togglePlay(track.id)}
                className={`px-5 py-3.5 rounded-2xl font-bold text-white flex items-center gap-2 transition ${
                  isPlaying ? 'bg-[#C97A5B]' : 'bg-[#7D9B76] hover:bg-[#5C7A56]'
                }`}
              >
                {isPlaying ? <Square className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                <span>{isPlaying ? (hi ? 'रोकें' : 'Stop') : hi ? 'धुन सुनें' : 'Listen'}</span>
              </button>
            </div>
            <p className="text-sm font-semibold text-[#6B4E1B] bg-[#FAF0D7]/70 px-4 py-2.5 rounded-2xl">
              {hi ? track.promptHi : track.prompt}
            </p>
          </div>
        );
      })}

      <button
        onClick={() => {
          stopMelody();
          onComplete();
        }}
        className="w-full py-4 rounded-2xl bg-[#4A3B32] text-white font-bold text-lg"
      >
        {hi ? 'मैंने संगीत का आनंद लिया — पूरा करें' : 'I Enjoyed This — Finish'}
      </button>
    </div>
  );
};

/* ---------------- 7. STORY RECALL ---------------- */
const StoryRecallGame: React.FC<{
  state: AppState;
  onUseHint: () => void;
  onComplete: () => void;
}> = ({ state, onUseHint, onComplete }) => {
  const hi = state.language === 'hi';
  const storyMem = state.memories[0];
  const [answered, setAnswered] = useState(false);
  const [feedback, setFeedback] = useState('');

  const options = [
    { id: 'mango', label: 'Malihabad, Lucknow (Mango Orchard)', labelHi: 'मलिहाबाद, लखनऊ (आम का बाग)', correct: true },
    { id: 'snow', label: 'A snowy mountain train', labelHi: 'बर्फ़ीले पहाड़ की ट्रेन', correct: false },
  ];

  return (
    <div className="warm-surface rounded-3xl bg-[#FFFDF9] border border-[#E8D9CA] p-5 space-y-4">
      <div className="p-4 rounded-2xl bg-[#FAF0D7]/60 border border-[#E8D5A8] space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold text-[#4A3B32]">{hi ? storyMem.titleHi : storyMem.title}</h3>
          <button
            onClick={() => speakText(hi ? storyMem.storyHi : storyMem.story, state.language, state.saathiDevice.voiceSpeed)}
            className="px-3 py-1.5 rounded-xl bg-white font-bold text-xs flex items-center gap-1 text-[#4A3B32]"
          >
            <Volume2 className="w-4 h-4 text-[#C97A5B]" />
            <span>{hi ? 'सुनें' : 'Listen'}</span>
          </button>
        </div>
        <p className="text-base text-[#4A3B32] leading-relaxed">{hi ? storyMem.storyHi : storyMem.story}</p>
      </div>

      <div className="flex items-center justify-between">
        <p className="font-bold text-lg text-[#4A3B32]">
          {hi ? 'इस प्यारी याद में आप बच्चों को कहाँ ले गई थीं?' : 'Where did you take Ananya and Rohan in this memory?'}
        </p>
        <button
          onClick={() => {
            onUseHint();
            setFeedback(hi ? 'संकेत: वहाँ बड़े दशहरी आम के पेड़ थे।' : 'Hint: There was a giant Dasheri mango tree there.');
          }}
          className="px-3 py-1.5 rounded-xl bg-[#E9F0E6] text-[#3F593A] font-bold text-xs flex items-center gap-1"
        >
          <Lightbulb className="w-3.5 h-3.5" />
          <span>{hi ? 'संकेत' : 'Hint'}</span>
        </button>
      </div>

      {feedback && <p className="text-sm font-bold text-[#5C7A56]">{feedback}</p>}

      <div className="grid grid-cols-1 gap-3">
        {options.map((opt) => (
          <button
            key={opt.id}
            disabled={answered}
            onClick={() => {
              if (opt.correct) {
                setAnswered(true);
                onComplete();
              } else {
                setFeedback(hi ? 'कहानी के ऊपर वाले हिस्से को एक बार फिर देखें।' : 'Take a quick peek at the story above.');
              }
            }}
            className="p-4 rounded-2xl bg-[#FAF6F0] border-2 border-[#DECFC0] hover:border-[#C97A5B] text-left font-bold text-[#4A3B32]"
          >
            {hi ? opt.labelHi : opt.label}
          </button>
        ))}
      </div>
    </div>
  );
};
