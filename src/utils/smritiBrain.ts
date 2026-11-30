import { AppState, BotPose, ConversationPhase, Language, PersonalFacts, RoutineCategory } from '../types';
import { tr } from '../i18n/translations';

export interface ParsedNewReminder {
  title: string;
  titleHi: string;
  time: string;
  time24: string;
  category: RoutineCategory;
  instructions: string;
  instructionsHi: string;
}

export interface BrainResult {
  id: string;
  text: string;
  pose: BotPose;
  convState: ConversationPhase;
  actions: string[];
  used: { field: string; value: string; source: string }[];
  emergency?: boolean;
  stop?: boolean;
  endConversation?: boolean;
  repeat?: boolean;
  navigateTab?: 'home' | 'routine' | 'games' | 'memories' | 'chats' | 'connect' | 'settings';
  openStageScene?: 'call' | 'medicine' | 'walk' | 'home';
  newReminder?: ParsedNewReminder;
}

/**
 * Modular optional adapter interface so an external AI backend can be plugged in
 * later without changing UI code. By default, Smriti runs 100% locally with zero API keys.
 */
export type OptionalExternalAiAdapter = (
  input: string,
  state: AppState,
  lastIntent?: string
) => Promise<BrainResult | null>;

let externalAdapter: OptionalExternalAiAdapter | null = null;

export function registerOptionalAiAdapter(adapter: OptionalExternalAiAdapter | null): void {
  externalAdapter = adapter;
}

export async function processUserMessage(
  text: string,
  state: AppState,
  lastIntent?: string
): Promise<BrainResult> {
  if (externalAdapter) {
    try {
      const remote = await externalAdapter(text, state, lastIntent);
      if (remote) return remote;
    } catch {
      // Gracefully fall back to local intent matching
    }
  }
  return evaluateSmritiInput(text, state, undefined, false, undefined, lastIntent);
}

const JOKES: { en: string; hi: string; hg: string }[] = [
  {
    en: 'Here is a gentle smile for you: Why did the mango tree wear sunglasses? Because its future was looking too bright!',
    hi: 'एक प्यारी सी मुस्कान के लिए: आम के पेड़ ने चश्मा क्यों पहना? क्योंकि धूप में उसकी चमक बहुत तेज़ थी!',
    hg: 'Ek pyara sa joke: Aam ke ped ne chashma kyun pehna? Kyunki dhoop mein uska future bahut bright tha!',
  },
  {
    en: 'Why does a cup of cardamom chai never feel lonely? Because it always brings everyone together for a chat!',
    hi: 'इलायची वाली चाय कभी अकेली क्यों नहीं होती? क्योंकि उसकी खुशबू सबको गपशप के लिए पास बुला लेती है!',
    hg: 'Elaichi chai kabhi akeli kyun nahi hoti? Kyunki uski khushboo sabko baatcheet ke liye paas bula leti hai!',
  },
  {
    en: 'What did the little Tulsi leaf say to the morning sun? Good morning, thank you for the warm hug!',
    hi: 'तुलसी के पत्ते ने सुबह की धूप से क्या कहा? सुप्रभात, इस प्यारी गर्माहट के लिए धन्यवाद!',
    hg: 'Tulsi ke patte ne subah ki dhoop se kya kaha? Good morning, is pyaari dhoop ke liye thank you!',
  },
];

let jokeIndex = 0;

function parseReminderCommand(text: string): ParsedNewReminder | null {
  const isMed = /medicine|tablet|pill|dawai|dawa|दवा|गोली/i.test(text);
  const isWater = /water|drink|hydrate|paani|पानी/i.test(text);
  const category: RoutineCategory = isMed ? 'medication' : isWater ? 'water' : 'personal_care';

  // Extract relative minutes ("in 10 minutes", "15 minute baad")
  const relMatch = text.match(/\b(?:in\s+)?(\d{1,3})\s*(?:minutes?|mins?|मिनट)(?:\s*(?:baad|mein|बाद|में))?/i);
  // Extract clock time ("at 8 pm", "at 17:30", "8:30 am", "8 baje")
  const clockMatch = text.match(/(?:\bat\s+)?(\d{1,2})(?:[:.](\d{2}))?\s*(a\.?m\.?|p\.?m\.?|baje|बजे)?/i);

  const targetDate = new Date();
  if (relMatch) {
    targetDate.setMinutes(targetDate.getMinutes() + Number(relMatch[1]));
  } else if (
    clockMatch &&
    (/\b(at|am|pm|a\.m\.|p\.m\.|baje)\b/i.test(clockMatch[0]) ||
      /\d{1,2}[:.]\d{2}|बजे/.test(clockMatch[0]))
  ) {
    let h = Number(clockMatch[1]);
    const m = Number(clockMatch[2] || 0);
    const suffix = (clockMatch[3] || '').toLowerCase().replace(/\./g, '');
    if (suffix === 'pm' || /\b(evening|night|shaam|raat)\b|शाम|रात/i.test(text)) {
      if (h < 12) h += 12;
    } else if (suffix === 'am' && h === 12) {
      h = 0;
    }
    if (h <= 23 && m <= 59) {
      targetDate.setHours(h, m, 0, 0);
    }
  } else {
    // Default gentle reminder 15 minutes from now when user simply says "Remind me to take medicine"
    targetDate.setMinutes(targetDate.getMinutes() + 15);
  }

  const time = targetDate.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
  const time24 = `${String(targetDate.getHours()).padStart(2, '0')}:${String(targetDate.getMinutes()).padStart(2, '0')}`;

  let cleanedTitle = text
    .replace(/\b(please|can you|smriti|remind me to|remind me|set a reminder to|set reminder|yaad dila(?:na|o| do)?|at \d{1,2}(?:[:.]\d{2})?\s*(?:am|pm|a\.m\.|p\.m\.)?|in \d{1,3}\s*(?:minutes?|mins?))\b/gi, ' ')
    .replace(/मुझे|कृपया|याद दिलाना|याद दिलाओ|याद दिला दें/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleanedTitle) {
    cleanedTitle = isMed ? 'Take Medicine' : isWater ? 'Drink Water' : 'Gentle Reminder';
  } else {
    cleanedTitle = cleanedTitle.charAt(0).toUpperCase() + cleanedTitle.slice(1);
  }

  const titleHi = isMed ? 'दवाई लेने का समय' : isWater ? 'पानी पीने का समय' : cleanedTitle;

  return {
    title: cleanedTitle,
    titleHi,
    time,
    time24,
    category,
    instructions: isMed
      ? 'Take your scheduled dose with water, then tap Done to confirm.'
      : 'Added via voice request and saved locally.',
    instructionsHi: isMed
      ? 'पानी के साथ अपनी निर्धारित दवाई लें, फिर "हो गया" दबाकर पुष्टि करें।'
      : 'आवाज़ निर्देश द्वारा जोड़ा गया और स्थानीय रूप से सहेजा गया।',
  };
}

const EMERGENCY_RE =
  /\b(i need help|need help|emergency|sos|help me)\b|\bfall(en)?\b(?! asleep)|\bfell\b(?! asleep)|can'?t breathe|cannot breathe|breathing (problem|difficulty)|badly hurt|urgent help|chest pain|\bdizzy\b|unconscious|bleeding|gir (gaya|gayi|gay[ai])|saans nahi|chakkar|seene mein dard|madad chahiye|बचाओ|मदद चाहिए|गिर (गया|गई|गयी)|साँस नहीं|सांस नहीं|चक्कर|सीने में दर्द|बहुत चोट/i;

const GOODBYE_RE =
  /\b(stop listening|end conversation|stop conversation|goodbye|good bye|bye bye|bye|talk to you later|see you later|see you)\b|sunna band|baat band|alvida|फिर मिलेंगे|अलविदा|सुनना बंद|बात बंद/i;

const STOP_RE =
  /^\s*(stop|stop speaking|be quiet|quiet|not now|leave me alone|shutup|shut up|abhi nahi|chup( raho| karo)?|bas|bolna band|रुको|रुकिए|चुप रहो|बोलना बंद|अभी नहीं|बस)[\s.!।]*$/i;

const HINGLISH_MARKERS_RE =
  /\b(kaise|kaisa|kaisi|theek|thik|achh?a|accha|batao|bataiye|mera|meri|mere|mujhe|main|mein|aap|aapka|aapki|aaj|kal|dawai|dawa|ghar|beta|beti|yaad|chahiye|sunao|suno|sunna|band|alvida|khush|udas|udaas|akela|akeli|dard|tabiyat|paani|pyaas|baje|kab|kahan|kaun|kya|kyun|humein|hum|baat|baatein|raha|rahi|karo|karein|hoon|hu|nahi|hai|ho|hoon|sakta|sakti|jaun|jaaye|aa|aayeg[aei]|gaya|gayi|gay[ai]|din|tareekh|kitne|shukriya|dhanyavad)\b/i;

export function detectTurnLanguage(text: string, fallbackLang: Language): Language {
  if (/[\u0900-\u097F]/.test(text)) {
    return 'hi';
  }
  if (HINGLISH_MARKERS_RE.test(text)) {
    return 'hg';
  }
  const asciiWords = text.trim().match(/[a-zA-Z]+/g) || [];
  if (asciiWords.length >= 2 && fallbackLang === 'hi') {
    return 'en';
  }
  return fallbackLang;
}

const INTENTS: [string, RegExp][] = [
  ['despair', /want to die|kill myself|end my life|marna chahta|marna chahti|jeena nahi|मरना चाहत|जीना नहीं/i],
  ['goodbye', GOODBYE_RE],
  ['stop', STOP_RE],
  ['repeat', /(repeat( your| last)?( response| answer| that)?|say (that |it )?again|phir se( boliye)?|dobara( boliye)?|फिर से|दोबारा)/i],
  ['emergency', EMERGENCY_RE],
  ['remindCreate', /\b(remind me|set (a )?reminder|add (a )?reminder)\b|yaad dila|याद दिला/i],
  ['showMedicines', /\b(show|list|check|view|what are|my)\b.*\b(medicines?|tablets?|pills?)\b|\b(medicines?|tablets?)\b|दवाइयाँ दिखाओ|दवा दिखाओ|मेरी दवा/i],
  ['callFamily', /\b(call|phone|dial|ring|talk to)\b.*\b(family|daughter|son|ananya|rohan|aarav|someone)\b|\bcall my family\b|परिवार को फ़ोन|फ़ोन लगाओ|कॉल करो/i],
  ['joke', /\b(joke|funny|make me laugh|smile)\b|चुटकुला|हँसाओ|मज़ाक|joke sunao/i],
  ['navGames', /\b(open|play|show|go to)\b.*\b(games?|puzzles?)\b|खेल खेल|गेम खोलो/i],
  ['navMemories', /\b(open|show|view|go to)\b.*\b(memor(?:y|ies)|memory box|photos?|albums?)\b|यादें खोलो|तस्वीरें दिखाओ/i],
  ['navRoutine', /\b(open|show|go to)\b.*\b(routine|my day|schedule|reminders?)\b|दिनचर्या दिखाओ|मेरा दिन/i],
  ['navSettings', /\b(open|go to)\b.*\bsettings?\b|सेटिंग्स खोलो/i],
  ['navConnect', /\b(open|go to)\b.*\b(companion|saathi|bot settings|bluetooth)\b|साथी खोलो/i],
  ['navHome', /\b(go home|open home|main menu)\b|मुख्य मेनू|होम पर जाओ/i],
  ['botName', /(what is|what'?s) your name|who are you|aapka naam|tumhara naam|आपका नाम|तुम्हारा नाम/i],
  ['name', /(what is|what'?s) my name|who am i|mera naam|main kaun|मेरा नाम|मैं कौन/i],
  ['knowMe', /do you know me|mujhe (jaante|pehchante)|मुझे (जानते|पहचानते)/i],
  ['age', /how old am i|my age|meri (umar|umr)|मेरी उम्र/i],
  ['birthday', /my birthday|mera janam ?din|मेरा जन्मदिन/i],
  ['language', /what language|kaunsi (bhasha|language)|कौन सी भाषा/i],
  ['hearVoice', /(hear|listen|play).*(voice|recording|message|note)|awaaz sun|आवाज़ सुन|आवाज सुन|voice message/i],
  ['familyVisit', /\b(kab aayeg[aei]|kab aane|when will .* (come|visit|arrive)|when is .* (coming|visiting))\b|कब आएंगे|कब आएगा|कब आएगी|मिलने कब/i],
  ['daughter', /daughter|\bbeti\b|ananya|बेटी/i],
  ['son', /\bson'?s?\b|\bbeta\b|rohan|aarav|बेटा|बेटे/i],
  ['spouse', /husband|\bwife\b|\bpati\b|patni|पति|पत्नी/i],
  ['food', /fav(ou?rite)? food|like to eat|pasand.*khana|पसंदीदा खाना/i],
  ['song', /fav(ou?rite)? song|\bsing\b|\bsong\b|music|gaana|\bgana\b|गाना|गीत|संगीत/i],
  ['hobby', /what do i like|my hobb|mujhe kya pasand|मेरा शौक|मुझे क्या पसंद/i],
  ['medicalBoundary', /diagnos|prescription|dosage|cure|treatment|बीमारी का इलाज|निदान|दवा की मात्रा/i],
  ['whyMed', /why.*medicine|dawai kyun|दवा क्यों/i],
  ['forgotMed', /forgot.*medicine|did i take.*medicine|dawai (li|bhool)|दवा.*(भूल|ली क्या)/i],
  ['appointment', /appointment|doctor.*(when|kab)|अपॉइंटमेंट|डॉक्टर कब/i],
  ['pain', /\bpain\b|hurts|\bdard\b|दर्द/i],
  ['unwell', /unwell|not (feeling )?well|\bsick\b|tabiyat|तबीयत|बीमार/i],
  ['thirsty', /thirsty|pyaas|water|पानी|प्यास/i],
  ['sleep', /can'?t sleep|cannot sleep|neend nahi|नींद नहीं/i],
  ['nobody', /nobody cares|no one cares|koi parwah nahi|कोई परवाह नहीं/i],
  ['lonely', /lonely|\balone\b|akela|akeli|अकेल/i],
  ['scared', /scared|afraid|worried|anxious|\bdarr?\b|ghabra|confused|डर|घबरा|परेशान/i],
  ['story', /story|kahani|कहानी/i],
  ['bored', /bored|\bbore\b|बोर|मन नहीं लग/i],
  ['goHome', /want to go home|ghar jana hai|घर जाना है|ghar kaise jaun|ghar kaise/i],
  ['whereAmI', /where am i|main kahan|मैं कहाँ|मैं कहां/i],
  ['live', /where do i live|my address|mera ghar kahan|मैं कहाँ रहत/i],
  ['glasses', /glasses|spectacles|chashma|चश्मा/i],
  ['today', /what did i do today|aaj (maine )?kya kiya|आज (मैंने )?क्या किया/i],
  ['next', /what (should|do) i do|today'?s plan|ab kya karu|aaj ka plan|next|अब क्या कर|अगली/i],
  ['weather', /\b(weather|temperature|rain|raining|forecast|hot outside|cold outside|mausam|barish)\b|मौसम|बारिश|तापमान/i],
  ['day', /what (day|date)|today'?s date|kaunsa din|aaj kya (din|tareekh)|आज की तारीख|कौन सा दिन|तारीख/i],
  ['time', /what('?s| is)? ?(the )?time|kitne baje|time kya|कितने बजे|समय क्या/i],
  ['howAreYou', /\b(how are you|how r u|how do you do|aap kaise|kaise ho|kaisi ho|sab kaise)\b|आप कैसे|कैसे हो|कैसी हो/i],
  ['whatDoing', /\b(what are you doing|whatcha doing|what do you do)\b|kya kar rahi|kya kar rahe|क्या कर रही|क्या कर रहे/i],
  ['happyMood', /\b(very happy|feeling happy|i'?m happy|i am happy|so happy|great day|wonderful|blessed|excited|khush|bahut achh?a|maza aa)\b|बहुत खुश|अच्छा लग रहा/i],
  ['feelingGood', /^\s*(i'?m |i am |feeling )?(fine|good|okay|ok|well|alright|doing well|doing good|not bad|better|theek hoon|thik hoon|theek hu|accha hoon|achha hoon|sab theek|मैं ठीक हूँ|ठीक हूँ|अच्छा हूँ)[\s.!।]*$/i],
  ['hello', /\b(hi|hello|hey|namaste|namaskar|good (morning|afternoon|evening|night))\b|नमस्ते|प्रणाम/i],
  ['thanks', /\b(thanks?|thank you|shukriya|dhanyavad)\b|शुक्रिया|धन्यवाद/i],
];

export function evaluateSmritiInput(
  text: string,
  state: AppState,
  langOverride?: Language,
  isDemoData = false,
  customFacts?: Partial<PersonalFacts>,
  lastIntent?: string
): BrainResult {
  const lang = langOverride || detectTurnLanguage(text, state.language);
  const T = (en: string, hi: string, hg: string) => tr(lang, en, hi, hg);
  const facts: Partial<PersonalFacts> = customFacts || state.personalFacts;
  const source = isDemoData ? 'Fictional demo data' : 'Saved by family';
  const used: { field: string; value: string; source: string }[] = [];

  const get = (k: keyof PersonalFacts): string | undefined => {
    const val = facts[k]?.trim();
    if (val) used.push({ field: k, value: val, source });
    return val || undefined;
  };

  const who = (roleKey: 'daughter' | 'son' | 'other') => {
    const match = state.emergencyContacts.find((c) => c.roleKey === roleKey);
    const val = isDemoData ? (roleKey === 'daughter' ? 'Priya' : undefined) : match?.name;
    if (val) used.push({ field: `${roleKey} name`, value: val, source });
    return val;
  };

  const matchedId = INTENTS.find(([, re]) => re.test(text))?.[0] || 'other';
  const say = (
    id: string,
    msg: string,
    extra: Partial<Omit<BrainResult, 'id' | 'text' | 'used'>> = {}
  ): BrainResult => ({
    id,
    text: msg,
    pose: 'speaking',
    convState: 'WAITING_FOR_REPLY',
    actions: [],
    used,
    ...extra,
  });

  const unknown = (id: string) =>
    say(
      id,
      T(
        'I’m not sure about that right now — it isn’t saved in your family notes yet. Would you like me to ask your family?',
        'मुझे अभी यह पक्का नहीं पता — यह परिवार के नोट्स में सेव नहीं है। क्या आपके परिवार से पूछें?',
        'Mujhe abhi yeh pakka nahi pata — yeh family notes mein saved nahi hai. Kya family se poochein?'
      ),
      { pose: 'reassure', convState: 'CLARIFYING', actions: ['call', 'notNow'] }
    );

  const now = Date.now();
  const clockStr = new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(now);
  const dateStr = new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(now);

  const upcoming = state.routines.find((r) => r.status === 'due' || r.status === 'upcoming');

  switch (matchedId) {
    case 'despair':
      return say(
        matchedId,
        T(
          'I’m so sorry you feel this way. You matter. Please talk to someone now: call your family, or Tele-MANAS on 14416. If you are in danger, call 112.',
          'आप ऐसा महसूस कर रहे हैं, इसका मुझे बहुत दुख है। आप अहम हैं। अभी परिवार को या टेली-मानस 14416 पर फ़ोन करें।',
          'Mujhe bahut dukh hai ki aap aisa feel kar rahe hain. Abhi family ko ya Tele-MANAS 14416 par call karein.'
        ),
        { pose: 'reassure', actions: ['helpline', 'call', 'help'] }
      );
    case 'goodbye':
      return say(
        matchedId,
        T(
          'Goodbye for now. Take gentle care of yourself, and tap Start Conversation whenever you want to talk again.',
          'अभी के लिए नमस्ते। अपना ध्यान रखिए, जब भी बात करने का मन करे मुझे पुकार लीजिएगा।',
          'Alvida abhi ke liye. Apna dhyan rakhiye, jab bhi baat karni ho mujhe bula lijiyega.'
        ),
        { pose: 'wave', convState: 'IDLE', endConversation: true }
      );
    case 'stop':
      return say(
        matchedId,
        T(
          'Okay, stopping now. Take your quiet time whenever you wish.',
          'ठीक है, मैं अभी रुक रही हूँ। आप आराम से शांत समय बिताएँ।',
          'Theek hai, main abhi ruk rahi hoon. Aap aaram se shant samay bitayein.'
        ),
        { pose: 'sleep', convState: 'PAUSED', stop: true, endConversation: true }
      );
    case 'repeat':
      return say(matchedId, '', { repeat: true });
    case 'emergency':
      return say(
        matchedId,
        T(
          'I’m here with you. Stay still and safe. I am opening your help alert and emergency phone numbers right now.',
          'मैं आपके साथ हूँ। सुरक्षित रहें। मैं अभी मदद का संदेश और परिवार के फ़ोन नंबर खोल रही हूँ।',
          'Main aapke saath hoon. Safe rahein. Abhi help alert aur emergency phone numbers khol rahi hoon.'
        ),
        { pose: 'help', convState: 'ESCALATING', actions: ['sos112', 'call'], emergency: true }
      );
    case 'remindCreate': {
      const parsed = parseReminderCommand(text);
      if (!parsed) {
        return say(
          matchedId,
          T(
            'Tell me what to remind you about, for example: "Remind me to take medicine at 8 pm".',
            'बताइए क्या याद दिलाना है, जैसे: "शाम 8 बजे दवाई लेना याद दिलाओ"।',
            'Bataiye kya yaad dilana hai, jaise: "Remind me to take medicine at 8 pm".'
          )
        );
      }
      return say(
        matchedId,
        T(
          `Saved! I added "${parsed.title}" for ${parsed.time} in your local reminders.`,
          `सहेजा गया! मैंने "${parsed.titleHi}" को ${parsed.time} के लिए आपके रिमाइंडर में जोड़ दिया है।`,
          `Save ho gaya! "${parsed.title}" (${parsed.time}) aapke reminders mein add kar diya hai.`
        ),
        { pose: 'reminder', newReminder: parsed, actions: ['routine', 'notNow'] }
      );
    }
    case 'showMedicines': {
      const meds = state.routines.filter((r) => r.category === 'medication');
      if (!meds.length) {
        return say(
          matchedId,
          T(
            'No medicines are currently scheduled. You can add one in My Day or Caregiver screen.',
            'अभी कोई दवाई दर्ज नहीं है। आप "मेरा दिन" में दवाई जोड़ सकती हैं।',
            'Abhi koi medicine scheduled nahi hai. "Mera Din" mein add kar sakte hain.'
          ),
          { pose: 'medicine', actions: ['routine'] }
        );
      }
      const listText = meds
        .map(
          (m) =>
            `${lang === 'hi' ? m.titleHi : m.title} (${m.time} — ${m.status === 'completed' ? T('Taken', 'ली जा चुकी', 'Taken') : T('Pending', 'बाकी', 'Pending')
            })`
        )
        .join('; ');
      return say(
        matchedId,
        T(
          `Here are your medicines: ${listText}. Please confirm only after taking a dose.`,
          `आपकी दवाइयों की सूची: ${listText}। कृपया दवाई लेने के बाद ही पुष्टि करें।`,
          `Aapki medicines: ${listText}. Dawai lene ke baad hi confirm karein.`
        ),
        { pose: 'medicine', actions: ['medicine', 'routine'] }
      );
    }
    case 'callFamily':
      return say(
        matchedId,
        T(
          'Opening your family phone numbers so you can tap to call right away.',
          'आपके परिवार के फ़ोन नंबर खोल रही हूँ ताकि आप एक टैप में बात कर सकें।',
          'Family ke phone numbers khol rahi hoon taaki aap call kar sakein.'
        ),
        { pose: 'call', openStageScene: 'call', actions: ['call'] }
      );
    case 'joke': {
      const j = JOKES[jokeIndex % JOKES.length];
      jokeIndex += 1;
      return say(matchedId, tr(lang, j.en, j.hi, j.hg), { pose: 'happy' });
    }
    case 'navGames':
      return say(matchedId, T('Opening Memory Games for you!', 'आपके लिए याददाश्त के खेल खोल रही हूँ!', 'Memory Games khol rahi hoon!'), {
        pose: 'game',
        navigateTab: 'games',
      });
    case 'navMemories':
      return say(matchedId, T('Opening your Memory Box!', 'आपका यादों का बक्सा खोल रही हूँ!', 'Memory Box khol rahi hoon!'), {
        pose: 'photos',
        navigateTab: 'memories',
      });
    case 'navRoutine':
      return say(matchedId, T('Opening Today’s Routine & Medicines!', 'आज की दिनचर्या और दवाइयाँ खोल रही हूँ!', 'Aaj ka Routine khol rahi hoon!'), {
        pose: 'reminder',
        navigateTab: 'routine',
      });
    case 'navSettings':
      return say(matchedId, T('Opening Settings.', 'सेटिंग्स खोल रही हूँ।', 'Settings khol rahi hoon.'), {
        navigateTab: 'settings',
      });
    case 'navConnect':
      return say(matchedId, T('Opening Smriti Companion device screen.', 'स्मृति साथी डिवाइस स्क्रीन खोल रही हूँ।', 'Smriti Companion screen khol rahi hoon.'), {
        navigateTab: 'connect',
      });
    case 'navHome':
      return say(matchedId, T('Going back to the Home menu.', 'मुख्य मेनू पर वापस आ गए हैं।', 'Home menu par wapas aa gaye hain.'), {
        pose: 'wave',
        navigateTab: 'home',
      });
    case 'botName':
      return say(
        matchedId,
        T(
          'I’m Smriti, your companion. You can talk to me whenever you need help.',
          'मैं स्मृति हूँ, आपकी साथी। जब चाहें मुझसे बात करें।',
          'Main Smriti hoon, aapki saathi. Jab chahein baat karein.'
        ),
        { pose: 'heart' }
      );
    case 'name': {
      const v = get('preferredName');
      return v
        ? say(
          matchedId,
          T(
            `Your name is ${v}. I’m happy to remind you whenever you need.`,
            `आपका नाम ${v} है। जब चाहें, मैं बता दूँगी।`,
            `Aapka naam ${v} hai. Jab chahein, main bata dungi.`
          ),
          { pose: 'memory' }
        )
        : unknown(matchedId);
    }
    case 'knowMe': {
      const v = get('preferredName') || get('hobby');
      return v
        ? say(
          matchedId,
          T(
            `I know some things you’ve chosen to share, like ${v}. I’m here to help you.`,
            `आपकी बताई कुछ बातें जानती हूँ, जैसे ${v}। मैं मदद के लिए हूँ।`,
            `Aapki batayi kuch baatein jaanti hoon, jaise ${v}.`
          ),
          { pose: 'memory' }
        )
        : unknown(matchedId);
    }
    case 'age': {
      const v = get('age');
      return v
        ? say(matchedId, T(`You are ${v} years old.`, `आपकी उम्र ${v} साल है।`, `Aapki umar ${v} saal hai.`), { pose: 'memory' })
        : unknown(matchedId);
    }
    case 'birthday': {
      const v = get('birthday');
      return v
        ? say(matchedId, T(`Your saved birthday is ${v}.`, `आपका जन्मदिन ${v} लिखा है।`, `Aapka birthday ${v} saved hai.`), { pose: 'memory' })
        : unknown(matchedId);
    }
    case 'language': {
      const v = get('language');
      return v
        ? say(matchedId, T(`You prefer speaking in ${v}.`, `आप ${v} में बात करना पसंद करते हैं।`, `Aap ${v} mein baat karna pasand karte hain.`), { pose: 'memory' })
        : unknown(matchedId);
    }
    case 'live': {
      const v = get('homeDescription');
      return v
        ? say(matchedId, T(`You live at ${v}.`, `आप ${v} में रहते हैं।`, `Aap ${v} mein rehte hain.`), { pose: 'home', actions: ['home'] })
        : unknown(matchedId);
    }
    case 'daughter':
    case 'son': {
      const n = who(matchedId);
      if (!n) return unknown(matchedId);
      const rel = matchedId === 'daughter' ? T('daughter', 'बेटी', 'beti') : T('son', 'बेटे', 'bete');
      return say(
        matchedId,
        T(`Your ${rel}’s name is ${n}. Would you like to call?`, `आपकी/आपके ${rel} का नाम ${n} है। फ़ोन करें?`, `Aapke ${rel} ka naam ${n} hai. Call karein?`),
        { pose: 'memory', actions: [`call:${matchedId}`, 'photos', 'notNow'] }
      );
    }
    case 'spouse': {
      const v = get('spouse');
      return v
        ? say(matchedId, T(`The saved name of your spouse is ${v}.`, `आपके जीवनसाथी का लिखा हुआ नाम ${v} है।`, `Aapke spouse ka saved naam ${v} hai.`), { pose: 'memory' })
        : unknown(matchedId);
    }
    case 'food': {
      const v = get('food');
      return v
        ? say(matchedId, T(`Your family saved that you enjoy ${v}.`, `आपको ${v} पसंद है।`, `Aapko ${v} pasand hai.`), { pose: 'memory' })
        : unknown(matchedId);
    }
    case 'hobby': {
      const v = get('hobby');
      return v
        ? say(matchedId, T(`You enjoy ${v}. Would you like to spend some time on it?`, `आपको ${v} पसंद है। थोड़ा समय बिताएँ?`, `Aapko ${v} pasand hai. Thoda time bitayein?`), {
          pose: 'memory',
          actions: ['game', 'notNow'],
        })
        : unknown(matchedId);
    }
    case 'song': {
      const v = get('song');
      return v
        ? say(matchedId, T(`Your saved favourite is ${v}. You can play it inside your Memory Box.`, `आपका पसंदीदा गाना ${v} है। आप इसे यादों के बक्से में सुन सकते हैं।`, `Aapka favourite gaana ${v} hai.`), {
          pose: 'heart',
          actions: ['photos', 'notNow'],
        })
        : unknown(matchedId);
    }
    case 'hearVoice': {
      const voiceNote = state.memories.find((m) => m.category === 'voice_messages');
      if (voiceNote) {
        const whoSaved = voiceNote.addedBy || voiceNote.peopleNames[0] || T('your family', 'परिवार', 'family');
        return say(
          matchedId,
          T(
            `${whoSaved} left a warm voice message "${voiceNote.title}" in your Memory Box. Opening your Memory Box so you can hear it!`,
            `${whoSaved} ने आपके लिए "${voiceNote.titleHi}" आवाज़ संदेश सहेजा है। मैं यादों का बक्सा खोल रही हूँ ताकि आप उसे सुन सकें!`,
            `${whoSaved} ne aapke liye "${voiceNote.title}" voice message chhoda hai. Main Memory Box khol rahi hoon!`
          ),
          { pose: 'photos', navigateTab: 'memories', actions: ['photos', 'notNow'] }
        );
      }
      return say(
        matchedId,
        T('Would you like to look at your Memory Box photos and voice messages together?', 'साथ में यादों के बक्से की तस्वीरें और आवाज़ संदेश देखें?', 'Saath mein Memory Box ki photos aur voice messages dekhein?'),
        { pose: 'photos', actions: ['photos', 'notNow'] }
      );
    }
    case 'familyVisit': {
      const targetName =
        (/daughter|beti|बेटी|ananya/i.test(text) ? who('daughter') : undefined) ||
        (/son|beta|बेटा|बेटे|rohan|aarav/i.test(text) ? who('son') : undefined) ||
        state.emergencyContacts[0]?.name;
      const voiceNote = state.memories.find((m) => m.category === 'voice_messages');
      const nameLabel = targetName || T('Your family', 'आपका परिवार', 'Aapke apne');
      const voiceOfferEn = voiceNote
        ? ` In the meantime, ${voiceNote.addedBy || 'your family'} saved a lovely voice message in your Memory Box. Would you like to hear it or call them?`
        : ' Would you like to call them or look at family photos together?';
      const voiceOfferHi = voiceNote
        ? ` तब तक क्या हम ${voiceNote.addedBy || 'परिवार'} का सहेजा हुआ आवाज़ संदेश सुनें या उन्हें फ़ोन करें?`
        : ' क्या हम उन्हें फ़ोन करें या परिवार की तस्वीरें देखें?';
      const voiceOfferHg = voiceNote
        ? ` Aap chahein toh hum tab tak ${voiceNote.addedBy || 'unka'} koi voice message sun lete hain ya call kar lete hain?`
        : ' Kya hum unhein call karein ya family photos dekhein?';
      return say(
        matchedId,
        T(
          `${nameLabel} loves visiting you. I don’t have today’s exact arrival time saved in your notes yet, so I won’t guess.${voiceOfferEn}`,
          `${nameLabel} आपसे बहुत प्यार करते हैं, हालांकि मेरे पास अभी आने का सही समय दर्ज नहीं है।${voiceOfferHi}`,
          `${nameLabel} aapse bahut pyaar karte hain — mere paas abhi aane ka exact time likha nahi hai, par woh aapse milne zaroor aayenge.${voiceOfferHg}`
        ),
        { pose: 'heart', actions: voiceNote ? ['photos', 'call', 'notNow'] : ['call', 'photos', 'notNow'] }
      );
    }
    case 'medicalBoundary':
      return say(
        matchedId,
        T(
          'I am here to keep you company, not to diagnose or give medical advice. Let us call your family or doctor if you feel unwell.',
          'मैं आपकी साथी हूँ और कोई चिकित्सीय सलाह या निदान नहीं दे सकती। अस्वस्थ लगने पर चलिए परिवार या डॉक्टर को फ़ोन करते हैं।',
          'Main aapki saathi hoon, medical diagnosis ya ilaj ki salah nahi de sakti. Tabiyat theek na ho to family ko call karein.'
        ),
        { pose: 'reassure', actions: ['call', 'notNow'] }
      );
    case 'whyMed': {
      const v = get('medicine');
      return v
        ? say(matchedId, T(`The saved instructions say: ${v}. Please ask your doctor before changing anything.`, `सेव निर्देश: ${v}। कुछ भी बदलने से पहले डॉक्टर से पूछें।`, `Saved instructions: ${v}.`), {
          pose: 'medicine',
        })
        : unknown(matchedId);
    }
    case 'forgotMed':
      return say(
        matchedId,
        T('Let’s check your medication record together. I never assume you’ve taken it unless confirmed.', 'चलिए आपका दवा रिकॉर्ड देखते हैं। मैं बिना पुष्टि के मानकर नहीं चलूँगी कि आपने दवा ली है।', 'Chaliye medicine record dekhte hain.'),
        { pose: 'medicine', actions: ['medicine'] }
      );
    case 'appointment': {
      const v = get('appointment');
      return v
        ? say(matchedId, T(`Your next recorded appointment: ${v}.`, `आपकी अगली अपॉइंटमेंट: ${v}।`, `Aapki agli appointment: ${v}.`), { pose: 'reminder', actions: ['call', 'notNow'] })
        : unknown(matchedId);
    }
    case 'pain':
    case 'unwell':
      return say(
        matchedId,
        T(
          'I’m sorry you are not feeling well. I cannot give medical advice, so let us reach out to your family or doctor right away.',
          'मुझे खेद है कि आपकी तबीयत ठीक नहीं है। मैं चिकित्सीय सलाह नहीं दे सकती, चलिए अभी परिवार या डॉक्टर से बात करते हैं।',
          'Sorry ki aapki tabiyat theek nahi hai. Chaliye abhi family ya doctor ko call karte hain.'
        ),
        { pose: 'reassure', actions: ['call', 'help', 'notNow'] }
      );
    case 'thirsty': {
      const v = get('water');
      return say(
        matchedId,
        v ? T(`Your drinking water is kept here: ${v}.`, `पानी यहाँ रखा है: ${v}।`, `Paani yahan rakha hai: ${v}.`) : T('Would you like a glass of water?', 'एक गिलास पानी लेंगे?', 'Ek glass paani lenge?'),
        { pose: 'reminder' }
      );
    }
    case 'glasses': {
      const v = get('glasses');
      return v
        ? say(matchedId, T(`The saved note says your glasses are usually here: ${v}.`, `लिखा है कि चश्मा अक्सर यहाँ होता है: ${v}।`, `Chashma aksar yahan hota hai: ${v}.`), { pose: 'memory' })
        : unknown(matchedId);
    }
    case 'sleep':
      return say(
        matchedId,
        T(
          'Resting can be hard some nights. Would you like to hear gentle music in your Memory Box or take three slow breaths together?',
          'कभी-कभी नींद आना कठिन होता है। क्या हम यादों के बक्से में शांत संगीत सुनें या साथ में धीरे-धीरे साँस लें?',
          'Kabhi-kabhi neend nahi aati. Kya hum Memory Box mein shaant music sunein ya saath mein gehri saans lein?'
        ),
        { pose: 'reassure', actions: ['photos', 'notNow'] }
      );
    case 'lonely':
    case 'scared':
    case 'nobody': {
      const voiceNote = state.memories.find((m) => m.category === 'voice_messages');
      const savedMentionEn = voiceNote
        ? ` ${voiceNote.addedBy || 'Your family'} also left a warm voice note "${voiceNote.title}" for you.`
        : '';
      const savedMentionHi = voiceNote
        ? ` ${voiceNote.addedBy || 'आपके परिवार'} ने आपके लिए एक प्यारा आवाज़ संदेश "${voiceNote.titleHi}" भी छोड़ा है।`
        : '';
      const savedMentionHg = voiceNote
        ? ` ${voiceNote.addedBy || 'Family'} ne aapke liye ek pyara voice note "${voiceNote.title}" bhi chhoda hai.`
        : '';
      return say(
        matchedId,
        T(
          `I am right here with you, and you are not alone. Take one slow, warm breath — you are safe.${savedMentionEn} Would you like to open your Memory Box or call someone close?`,
          `मैं बिल्कुल आपके साथ हूँ, आप अकेले नहीं हैं। एक धीमी साँस लें — आप सुरक्षित हैं।${savedMentionHi} क्या हम यादों का बक्सा देखें या किसी अपने को फ़ोन करें?`,
          `Main bilkul aapke saath hoon, aap akele nahi hain. Ek dheemi saans lein — aap safe hain.${savedMentionHg} Yaadein dekhein ya family ko call karein?`
        ),
        { pose: 'reassure', actions: ['photos', 'call', 'notNow'] }
      );
    }
    case 'goHome':
    case 'whereAmI': {
      const homeAddr = get('homeDescription');
      const homeLineEn = homeAddr ? ` Your saved home note says: ${homeAddr}.` : '';
      const homeLineHi = homeAddr ? ` आपके सेव किए हुए घर के नोट्स: ${homeAddr}।` : '';
      const homeLineHg = homeAddr ? ` Aapke saved ghar ke notes mein likha hai: ${homeAddr}.` : '';
      return say(
        matchedId,
        T(
          `Do not worry, I am right here with you and you are safe.${homeLineEn} I can show your home card and landmarks, or call your family right now.`,
          `बिलकुल चिंता मत कीजिए, मैं आपके साथ हूँ और आप सुरक्षित हैं।${homeLineHi} मैं आपका घर व रास्ता दिखा सकती हूँ या परिवार को फ़ोन लगा सकती हूँ।`,
          `Ghabraiye bilkul mat, main aapke saath hoon aur aap safe hain.${homeLineHg} Main ghar ka address aur landmarks dikha sakti hoon ya family ko call karwa sakti hoon.`
        ),
        { pose: 'home', actions: ['home', 'call', 'help'] }
      );
    }
    case 'story':
      return say(
        matchedId,
        T(
          'Here is a short peaceful story: A little seed waited quietly. Each morning it got warm sun and cool water, and one day two green leaves said Namaste!',
          'एक छोटी-सी कहानी: एक नन्हा बीज चुपचाप इंतज़ार करता रहा। रोज़ गुनगुनी धूप और पानी मिला, और एक दिन दो हरी पत्तियों ने मुस्कुराकर नमस्ते कहा!',
          'Ek chhoti kahani: Ek nanha beej shaanti se raha. Roz dhoop aur paani mila, aur ek din do hari pattiyon ne Namaste kaha!'
        ),
        { pose: 'heart', actions: ['photos', 'notNow'] }
      );
    case 'bored':
      return say(
        matchedId,
        T('Would you like to look at photos in your Memory Box or play a gentle memory game?', 'यादों के बक्से की तस्वीरें देखें या कोई हल्का खेल खेलें?', 'Memory Box ke photos dekhein ya halka memory game khelein?'),
        { pose: 'game', actions: ['photos', 'game', 'notNow'] }
      );
    case 'today': {
      const done = state.routines.filter((r) => r.status === 'completed').map((r) => (lang === 'hi' ? r.titleHi : r.title));
      return say(
        matchedId,
        done.length
          ? T(`Marked done today: ${done.join(', ')}.`, `आज पूरा लिखा गया: ${done.join(', ')}।`, `Aaj done mark hua: ${done.join(', ')}.`)
          : T('Nothing is marked as done yet today.', 'आज अभी कुछ पूरा नहीं लिखा है।', 'Aaj abhi kuch done mark nahi hai.'),
        { pose: 'reminder' }
      );
    }
    case 'next':
      return say(
        matchedId,
        upcoming
          ? T(`Next on your plan: ${upcoming.title} at ${upcoming.time}.`, `आगे का समय (${upcoming.time}): ${upcoming.titleHi}।`, `Agla plan (${upcoming.time}): ${upcoming.title}.`)
          : T('Nothing more is planned right now.', 'अभी और कुछ तय नहीं है।', 'Abhi aur kuch planned nahi hai.'),
        { pose: 'reminder' }
      );
    case 'weather':
      return say(
        matchedId,
        T(
          'I work peacefully right on your device without an internet weather feed, so I don’t have today’s temperature. Shall we look near the window together or ask your family?',
          'मैं आपके डिवाइस पर बिना इंटरनेट मौसम सेवा के काम करती हूँ, इसलिए मेरे पास अभी तापमान की जानकारी नहीं है। हम परिवार से पूछ सकते हैं।',
          'Mere paas abhi live mausam ya temperature ki jaankari nahi hai kyunki main offline aapke saath kaam karti hoon. Chahein toh family se pooch sakte hain.'
        ),
        { pose: 'reassure' }
      );
    case 'day':
      return say(matchedId, T(`Today is ${dateStr}.`, `आज ${dateStr} है।`, `Aaj ${dateStr} hai.`));
    case 'time':
      return say(matchedId, T(`It’s ${clockStr}.`, `अभी ${clockStr} बजे हैं।`, `Abhi ${clockStr} hua hai.`));
    case 'howAreYou': {
      const userName = get('preferredName');
      return say(
        matchedId,
        T(
          `I am always glad to spend time with you${userName ? `, ${userName}` : ''}! How are you feeling today?`,
          `मैं आपसे बात करके हमेशा खुश रहती हूँ${userName ? `, ${userName}` : ''}! आप आज कैसा महसूस कर रहे हैं?`,
          `Main toh aapse baat karke hamesha khush hoon${userName ? `, ${userName}` : ''}! Aaj aap kaisa mehsoos kar rahe hain?`
        ),
        { pose: 'heart' }
      );
    }
    case 'whatDoing':
      return say(
        matchedId,
        T(
          'I am right here chatting and keeping you warm company! How has your day been going?',
          'मैं तो बस आपसे प्यारी बातें कर रही हूँ! बताइए, आज आपका दिन कैसा बीत रहा है?',
          'Main toh aapse baatein kar rahi hoon! Aap bataiye, aaj aapka din kaisa raha?'
        ),
        { pose: 'happy' }
      );
    case 'happyMood':
      return say(
        matchedId,
        T(
          'That makes me so happy to hear! Did something special happen today, or is there a joyful story you want to share?',
          'यह सुनकर मुझे बहुत अच्छा लगा! क्या आज कुछ खास हुआ है, या आप कोई प्यारी बात साझा करना चाहेंगे?',
          'Yeh sunkar bahut achha laga! Aaj kuch khaas hua hai kya? Aap mujhe bataiye!'
        ),
        { pose: 'happy', actions: ['photos', 'game'] }
      );
    case 'feelingGood': {
      const followUp = lastIntent === 'hello' || lastIntent === 'howAreYou';
      return say(
        matchedId,
        followUp
          ? T(
              'That’s lovely to hear. Have you had your tea or a glass of water today?',
              'यह जानकर बहुत अच्छा लगा। क्या आपने आज अपनी चाय या पानी पिया?',
              'Yeh sunkar bahut achha laga! Kya aapne aaj apni chai ya paani piya?'
            )
          : T(
              'I am glad you are feeling alright. I am always right here whenever you want to chat, look at photos, or check your routine.',
              'यह जानकर सुकून मिला कि आप ठीक हैं। जब भी मन करे, हम बातें कर सकते हैं या तस्वीरें देख सकते हैं।',
              'Sun kar accha laga ki aap theek hain. Jab bhi mann kare hum baatein kar sakte hain.'
            ),
        { pose: 'heart' }
      );
    }
    case 'hello': {
      const userName = get('preferredName');
      return say(
        matchedId,
        T(
          `Namaste${userName ? ` ${userName}` : ''}! I am Smriti. How are you feeling today?`,
          `नमस्ते${userName ? ` ${userName}` : ''}! मैं स्मृति हूँ। आज आप कैसा महसूस कर रहे हैं?`,
          `Namaste${userName ? ` ${userName}` : ''}! Main Smriti hoon. Aaj aap kaisa mehsoos kar rahe hain?`
        ),
        { pose: 'wave' }
      );
    }
    case 'thanks':
      return say(
        matchedId,
        T('You are most welcome. I am happy to be with you — what else is on your mind?', 'आपका बहुत स्वागत है। आपके साथ रहकर अच्छा लगता है — बताइए और क्या बात करें?', 'Aapka swagat hai. Aapke saath rehkar accha lagta hai.'),
        { pose: 'heart' }
      );
    default:
      return say(
        matchedId,
        T(
          'I am listening carefully. We can chat about your day, check medicines, call family, look at photos, or hear a story or joke — what would you like?',
          'मैं ध्यान से सुन रही हूँ। हम आपके दिन के बारे में बात कर सकते हैं, दवा देख सकते हैं, परिवार को फ़ोन कर सकते हैं या कोई कहानी सुन सकते हैं — बताइए?',
          'Main dhyan se sun rahi hoon. Hum aapke din ki baat kar sakte hain, medicine check kar sakte hain, family ko call ya joke sun sakte hain — bataiye?'
        ),
        { pose: 'wave', actions: ['medicine', 'call', 'game'] }
      );
  }
}
