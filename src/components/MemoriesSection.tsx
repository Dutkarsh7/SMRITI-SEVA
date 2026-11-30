import React, { useState } from 'react';
import {
  Volume2,
  MapPin,
  Calendar,
  Users,
  Music,
  ArrowLeft,
  Mic,
  Heart,
  Play,
  Square,
  PhoneCall,
} from 'lucide-react';
import { AppState, MemoryCategory, MemoryItem } from '../types';
import { MemoryIllustration } from './Illustrations';
import { SmritiBot } from './SmritiBot';
import { playSoothingMelody, speakText, stopMelody, stopSpeaking } from '../utils/speech';
import { tr } from '../i18n/translations';

interface Props {
  state: AppState;
  onViewMemory: () => void;
  onToggleFav: (id: string) => void;
  onSaveUserStory: (id: string, story: string) => void;
  onCallFamily: () => void;
}

const CATEGORIES: { id: 'all' | 'fav' | MemoryCategory; label: string; labelHi: string; labelHg: string }[] = [
  { id: 'all', label: 'All', labelHi: 'सब', labelHg: 'Sab' },
  { id: 'fav', label: '♥ Favourites', labelHi: '♥ पसंदीदा', labelHg: '♥ Favourites' },
  { id: 'family_photos', label: 'My Family', labelHi: 'मेरा परिवार', labelHg: 'Mera Parivar' },
  { id: 'life_stories', label: 'My Life Story', labelHi: 'मेरी कहानी', labelHg: 'Meri Kahani' },
  { id: 'familiar_places', label: 'Favourite Places', labelHi: 'प्यारी जगहें', labelHg: 'Pyari Jagah' },
  { id: 'favorite_songs', label: 'Music & Stories', labelHi: 'संगीत और गीत', labelHg: 'Music aur Geet' },
  { id: 'voice_messages', label: 'Voice Notes', labelHi: 'आवाज़ संदेश', labelHg: 'Voice Notes' },
  { id: 'milestones', label: 'Milestones', labelHi: 'उत्सव', labelHg: 'Milestones' },
];

export const MemoriesSection: React.FC<Props> = ({
  state,
  onViewMemory,
  onToggleFav,
  onSaveUserStory,
  onCallFamily,
}) => {
  const lang = state.language;
  const hi = lang === 'hi';
  const T = (en: string, h: string, hg: string) => tr(lang, en, h, hg);

  const [filter, setFilter] = useState<'all' | 'fav' | MemoryCategory>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [playingSong, setPlayingSong] = useState(false);
  const [botSays, setBotSays] = useState('');
  const [userStoryDraft, setUserStoryDraft] = useState('');

  const visibleMemories = state.memories.filter((m) => m.visibility !== 'family');
  const filtered =
    filter === 'all'
      ? visibleMemories
      : filter === 'fav'
      ? visibleMemories.filter((m) => m.fav)
      : visibleMemories.filter((m) => m.category === filter);

  const selected = visibleMemories.find((m) => m.id === selectedId) || null;

  const openMemory = (mem: MemoryItem) => {
    stopSpeaking();
    stopMelody();
    setPlayingSong(false);
    setSelectedId(mem.id);
    setUserStoryDraft(mem.userStoryNote || '');
    setBotSays(T('Would you like to hear about this memory?', 'इस याद के बारे में सुनेंगे?', 'Is yaad ke baare mein sunenge?'));
    onViewMemory();
  };

  const askAbout = (mode: 'tell' | 'who' | 'where' | 'miss') => {
    if (!selected) return;
    let reply = '';
    if (mode === 'tell') {
      reply = hi ? `${selected.titleHi}। ${selected.storyHi}` : `${selected.title}. ${selected.story}`;
    } else if (mode === 'who') {
      reply =
        selected.verified && selected.peopleNames.length
          ? T(
              `This memory is labelled: ${selected.peopleNames.join(', ')} (${selected.relationships}). We can look as long as you like.`,
              `इस पर लिखा है: ${selected.peopleNames.join(', ')} (${selected.relationshipsHi})। जितनी देर चाहें देखें।`,
              `Is par likha hai: ${selected.peopleNames.join(', ')}.`
            )
          : T(
              'I don’t have confirmed names saved for this. We can enjoy looking together.',
              'पक्के नाम सेव नहीं हैं। साथ में देखते हैं।',
              'Confirmed naam saved nahi hain. Saath mein dekhte hain.'
            );
    } else if (mode === 'where') {
      reply = selected.place
        ? T(
            `It is saved with the place: ${selected.place}.`,
            `इसकी जगह लिखी है: ${selected.place}।`,
            `Iski jagah saved hai: ${selected.place}.`
          )
        : T(
            'I don’t have the place saved. Would you like to enjoy looking together?',
            'जगह सेव नहीं है। साथ में देखें?',
            'Jagah saved nahi hai. Saath mein dekhein?'
          );
    } else {
      reply = T(
        'It sounds like this means a lot to you. Would you like another memory, or to call someone close?',
        'लगता है यह आपके लिए ख़ास है। एक और याद देखें या किसी अपने को फ़ोन करें?',
        'Lagta hai yeh aapke liye khaas hai. Ek aur yaad dekhein ya call karein?'
      );
    }
    setBotSays(reply);
    speakText(reply, lang, state.proactive.speed);
  };

  if (selected) {
    const idx = visibleMemories.findIndex((m) => m.id === selected.id);
    const nextMem = visibleMemories[(idx + 1) % visibleMemories.length];

    return (
      <div className="space-y-4 pb-8">
        <button
          onClick={() => {
            stopSpeaking();
            stopMelody();
            setPlayingSong(false);
            setSelectedId(null);
          }}
          className="smriti-pill-btn ghost"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>{T('Back to my memories', 'सारी यादें', 'Saari yaadein')}</span>
        </button>

        <article className="smriti-card p-5 sm:p-6 space-y-4">
          <MemoryIllustration
            illustrationKey={selected.illustrationKey}
            photoUrl={selected.photoUrl}
            title={hi ? selected.titleHi : selected.title}
            className="w-full h-56 sm:h-72"
          />

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
              <span className="px-3 py-1 rounded-full bg-[var(--peach)] flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" /> {selected.dateLabel}
              </span>
              {selected.place && (
                <span className="px-3 py-1 rounded-full border border-[var(--soft)] flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" /> {selected.place}
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold">{hi ? selected.titleHi : selected.title}</h1>
            <p className="text-base font-bold opacity-80 flex items-center gap-1.5">
              <Users className="w-4 h-4" />
              <span>{hi ? selected.relationshipsHi : selected.relationships}</span>
            </p>
          </div>

          <div className="flex justify-center">
            <SmritiBot state="idle" pose="photos" mini />
          </div>

          <div className="smriti-bubble" aria-live="polite">
            {botSays}
          </div>

          <p className="p-4 rounded-2xl bg-[var(--bg)] border border-[var(--soft)] text-lg leading-relaxed">
            {hi ? selected.storyHi : selected.story}
          </p>

          {/* Interactive Voice Memory Prompts (exact HTML chips) */}
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'tell' as const, label: T('Tell me about this', 'इसके बारे में बताएँ', 'Iske baare mein batayein') },
              { id: 'who' as const, label: T('Who is this?', 'ये कौन हैं?', 'Yeh kaun hain?') },
              { id: 'where' as const, label: T('Where was this?', 'यह कहाँ की है?', 'Yeh kahan ki hai?') },
              { id: 'miss' as const, label: T('I miss them', 'उनकी याद आती है', 'Unki yaad aati hai') },
            ].map((chip) => (
              <button
                key={chip.id}
                onClick={() => askAbout(chip.id)}
                className="px-4 py-2 rounded-full border-2 border-[var(--soft)] bg-[var(--bg)] font-bold text-sm cursor-pointer hover:border-[var(--main)]"
              >
                {chip.label}
              </button>
            ))}
          </div>

          <div className="grid gap-2.5">
            {selected.recordedAudioDataUrl && (
              <div className="p-3.5 rounded-2xl border-2 border-[var(--main)] bg-[var(--bg)] space-y-2">
                <p className="font-bold text-sm flex items-center gap-2">
                  <Mic className="w-4 h-4 text-[var(--main)]" />
                  <span>{T('Family Voice Message', 'परिवार का आवाज़ संदेश', 'Family Voice Message')}</span>
                </p>
                <audio controls src={selected.recordedAudioDataUrl} className="w-full" />
              </div>
            )}

            <button onClick={() => askAbout('tell')} className="smriti-pill-btn w-full text-lg">
              <Volume2 className="w-5 h-5" />{' '}
              {selected.category === 'voice_messages' && !selected.recordedAudioDataUrl
                ? T('Listen to voice message', 'आवाज़ संदेश सुनें', 'Voice message sunein')
                : T('Listen to the story', 'कहानी सुनें', 'Kahani sunein')}
            </button>

            {selected.melodyId && (
              <button
                onClick={() => {
                  if (playingSong) {
                    stopMelody();
                    setPlayingSong(false);
                  } else {
                    setPlayingSong(true);
                    playSoothingMelody(selected.melodyId!, () => setPlayingSong(false));
                  }
                }}
                className="smriti-pill-btn w-full text-lg"
              >
                {playingSong ? <Square className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                <span>{playingSong ? T('Stop', 'रोकें', 'Rokein') : T('Play saved melody', 'मधुर धुन सुनें', 'Melody sunein')}</span>
              </button>
            )}

            <button onClick={() => openMemory(nextMem)} className="smriti-pill-btn w-full">
              {T('Next memory', 'अगली याद', 'Agli yaad')} →
            </button>

            <button
              onClick={() => onToggleFav(selected.id)}
              className="smriti-pill-btn ghost w-full"
            >
              {selected.fav ? `♥ ${T('Favourite', 'पसंदीदा', 'Favourite')}` : `♡ ${T('Add to favourites', 'पसंदीदा बनाएँ', 'Favourite banayein')}`}
            </button>

            <button onClick={onCallFamily} className="smriti-pill-btn ghost w-full">
              <PhoneCall className="w-4 h-4" /> {T('Call family', 'परिवार को फ़ोन', 'Family ko call')}
            </button>
          </div>

          {/* Add my own story */}
          <details className="p-4 rounded-2xl border-2 border-[var(--soft)] bg-[var(--bg)]">
            <summary className="font-bold cursor-pointer">
              ✍️ {T('Add my story', 'अपनी कहानी जोड़ें', 'Apni kahani jodein')}
            </summary>
            <div className="space-y-3 pt-3">
              <textarea
                rows={3}
                value={userStoryDraft}
                onChange={(e) => setUserStoryDraft(e.target.value)}
                placeholder={T('Type or dictate your own memory note here…', 'यहाँ अपनी बात लिखें…', 'Yahan apni baat likhein…')}
                className="w-full p-3 rounded-2xl border-2 border-[var(--main)] bg-[var(--card)]"
              />
              <button
                onClick={() => {
                  onSaveUserStory(selected.id, userStoryDraft.trim());
                  setBotSays(T('Saved your story in your Memory Box!', 'आपकी कहानी यादों के बक्से में सेव हो गई!', 'Aapki story Memory Box mein save ho gayi!'));
                }}
                className="smriti-pill-btn w-full"
              >
                {T('Save story', 'कहानी सेव करें', 'Story save karein')}
              </button>
            </div>
          </details>
        </article>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-8">
      <div className="smriti-card p-5 space-y-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold flex items-center gap-2">
          <Heart className="w-7 h-7 text-[var(--terracotta)]" />
          <span>{T('My Memory Box', 'मेरा यादों का बक्सा', 'Mera Memory Box')}</span>
        </h1>
        <p className="text-base opacity-85">
          {T(
            'Your favourite people, places, voice messages, and cherished moments.',
            'आपके प्यारे लोग, जगहें, आवाज़ संदेश और मधुर पल।',
            'Aapke favourite log, jagah, voice messages aur pyare pal.'
          )}
        </p>
      </div>

      {/* Category Filter Chips */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setFilter(cat.id)}
            aria-pressed={filter === cat.id}
            className={`px-4 py-2.5 rounded-full text-sm font-bold whitespace-nowrap border-2 cursor-pointer transition ${
              filter === cat.id
                ? 'bg-[var(--main)] text-[var(--onmain)] border-[var(--main)]'
                : 'bg-[var(--card)] border-[var(--soft)]'
            }`}
          >
            {tr(lang, cat.label, cat.labelHi, cat.labelHg)}
          </button>
        ))}
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((mem) => (
          <button
            key={mem.id}
            onClick={() => openMemory(mem)}
            className="smriti-card p-0 overflow-hidden text-left hover:border-[var(--main)] transition flex flex-col cursor-pointer"
          >
            <MemoryIllustration
              illustrationKey={mem.illustrationKey}
              photoUrl={mem.photoUrl}
              title={hi ? mem.titleHi : mem.title}
              className="w-full h-44 rounded-none"
            />
            <div className="p-4 space-y-1 flex-1">
              <div className="flex items-center justify-between text-xs font-bold opacity-75">
                <span>{mem.dateLabel}</span>
                {mem.fav && <span>♥</span>}
                {mem.category === 'voice_messages' && (
                  <span className="inline-flex items-center gap-1">
                    <Mic className="w-3.5 h-3.5" /> Voice Note
                  </span>
                )}
                {mem.category === 'favorite_songs' && (
                  <span className="inline-flex items-center gap-1">
                    <Music className="w-3.5 h-3.5" /> Song
                  </span>
                )}
              </div>
              <h2 className="text-xl font-extrabold">{hi ? mem.titleHi : mem.title}</h2>
              <p className="text-sm font-bold text-[var(--terracotta)]">
                {hi ? mem.relationshipsHi : mem.relationships}
              </p>
              <p className="text-sm opacity-80 line-clamp-2">{hi ? mem.storyHi : mem.story}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
