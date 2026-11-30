import React, { useEffect, useRef, useState } from 'react';
import { Volume2, Copy, ExternalLink, PhoneCall, MapPin, Bluetooth, CheckCircle2, MicOff } from 'lucide-react';
import { AppState, BotPose, BotState, ConversationPhase, FamiliarPerson } from '../types';
import { SmritiBot } from './SmritiBot';
import { PersonAvatar } from './Illustrations';
import { BrainResult, ParsedNewReminder, processUserMessage } from '../utils/smritiBrain';
import {
  BrowserSpeechRecognition,
  getOptionalSttEndpoint,
  getSpeechRecognitionCtor,
  isMediaRecorderSupported,
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
  isVoiceSecureContext,
  pickBestAudioMimeType,
  RecordedAudioResult,
  releaseMediaStream,
  speakText,
  stopSpeaking,
  transcribeWithOptionalBackend,
  verifyMicrophonePermission,
  VoiceDiagnosticLog,
} from '../utils/speech';
import { tr } from '../i18n/translations';

export type MainNavTab = 'home' | 'routine' | 'games' | 'memories' | 'chats' | 'connect' | 'settings' | 'mascot' | 'demo';

type StageScene =
  | { id: 'menu' }
  | { id: 'call' }
  | { id: 'callType'; person: 'daughter' | 'son' | 'other' }
  | { id: 'callGo'; person: 'daughter' | 'son' | 'other'; kind: 'voice' | 'video' }
  | { id: 'medicine' }
  | { id: 'medDone' }
  | { id: 'medLater' }
  | { id: 'medCheck' }
  | { id: 'walk' }
  | { id: 'walking' }
  | { id: 'welcome' }
  | { id: 'okLater' }
  | { id: 'home' }
  | { id: 'sos' }
  | { id: 'more' }
  | { id: 'quiet' }
  | { id: 'answer'; result: BrainResult };

interface Props {
  state: AppState;
  onNavigate: (tab: MainNavTab) => void;
  onSetConsent: (allowAll: boolean) => void;
  onDismissConsentLater: () => void;
  onTogglePause: () => void;
  onAcknowledgeMedicine: () => void;
  onSnoozeMedicine: () => void;
  onAcknowledgeWalk: () => void;
  onSnoozeWalk: () => void;
  onCreateReminderFromVoice: (r: ParsedNewReminder) => void;
  onOpenSos: () => void;
  onCancelHelp: () => void;
  onLogChat: (userText: string, smritiText: string) => void;
  onSelectPerson?: (p: FamiliarPerson) => void;
}

const MAX_RECORDING_SECONDS = 45;
const UTTERANCE_SETTLE_MS = 950;
const ECHO_GUARD_MS = 350;
const MAX_HANDS_FREE_EMPTY_RETRIES = 2;

export const BotStageHome: React.FC<Props> = ({
  state,
  onNavigate,
  onSetConsent,
  onDismissConsentLater,
  onTogglePause,
  onAcknowledgeMedicine,
  onSnoozeMedicine,
  onAcknowledgeWalk,
  onSnoozeWalk,
  onCreateReminderFromVoice,
  onOpenSos,
  onCancelHelp,
  onLogChat,
}) => {
  const lang = state.language;
  const T = (en: string, hi: string, hg: string) => tr(lang, en, hi, hg);

  const [scene, setScene] = useState<StageScene>({ id: 'menu' });
  const [botState, setBotState] = useState<BotState>('idle');
  const [convPhase, setConvPhase] = useState<ConversationPhase>('IDLE');
  const [handsFreeActive, setHandsFreeActive] = useState(false);
  const [resumedTurnNotice, setResumedTurnNotice] = useState(false);
  const [heardText, setHeardText] = useState<string>('');
  const [finalRecognizedText, setFinalRecognizedText] = useState<string>('');
  const [interimText, setInterimText] = useState<string>('');
  const [recording, setRecording] = useState(false);
  const [recordingMode, setRecordingMode] = useState<'none' | 'speech_recognition' | 'media_recorder_stt' | 'audio_test'>('none');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [voiceNote, setVoiceNote] = useState<string>('');
  const [recordedAudio, setRecordedAudio] = useState<RecordedAudioResult | null>(null);
  const [diagnosticLogs, setDiagnosticLogs] = useState<VoiceDiagnosticLog[]>([]);
  const [typeOpen, setTypeOpen] = useState(false);
  const [typedInput, setTypedInput] = useState('');
  const [copiedMsg, setCopiedMsg] = useState('');

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const mediaChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<number | null>(null);
  const utteranceCommitTimerRef = useRef<number | null>(null);
  const resumeListenTimerRef = useRef<number | null>(null);
  const recordingStartedAtRef = useRef<number>(0);
  const activeModeRef = useRef<'none' | 'speech_recognition' | 'media_recorder_stt' | 'audio_test'>('none');
  const voiceSessionIdRef = useRef<number>(0);
  const processedSessionRef = useRef<number>(-1);
  const erroredSessionRef = useRef<number>(-1);
  const finalTranscriptRef = useRef<string>('');
  const interimTranscriptRef = useRef<string>('');
  const handsFreeRef = useRef<boolean>(false);
  const startingVoiceRef = useRef<boolean>(false);
  const triedEnUsFallbackRef = useRef<boolean>(false);
  const isPausedRef = useRef<boolean>(state.proactive.paused);
  const mountedRef = useRef<boolean>(true);
  const consecutiveNoSpeechRef = useRef<number>(0);
  const lastAssistantIntentRef = useRef<string | undefined>(undefined);
  const lastSpokenRef = useRef<string>(T('Namaste! What shall we do?', 'नमस्ते! आज क्या करें?', 'Namaste! Aaj kya karein?'));

  const medicineRoutine = state.routines.find((r) => r.category === 'medication' && r.status !== 'completed');
  const anyMedDoneToday = state.routines.some((r) => r.category === 'medication' && r.status === 'completed');
  const speechRecSupported = isSpeechRecognitionSupported();
  const mediaRecSupported = isMediaRecorderSupported();
  const speechSynthSupported = isSpeechSynthesisSupported();
  const sttEndpointConfigured = Boolean(getOptionalSttEndpoint());

  const setHandsFree = (active: boolean) => {
    handsFreeRef.current = active;
    setHandsFreeActive(active);
    if (!active) {
      consecutiveNoSpeechRef.current = 0;
      setResumedTurnNotice(false);
    }
  };

  const clearHandsFreeTimers = () => {
    if (utteranceCommitTimerRef.current !== null) {
      window.clearTimeout(utteranceCommitTimerRef.current);
      utteranceCommitTimerRef.current = null;
    }
    if (resumeListenTimerRef.current !== null) {
      window.clearTimeout(resumeListenTimerRef.current);
      resumeListenTimerRef.current = null;
    }
  };

  const pushDiagnostic = (source: VoiceDiagnosticLog['source'], detail: string) => {
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    console.info(`[SmritiVoice:${source}] ${detail}`);
    setDiagnosticLogs((prev) => [{ id: `${Date.now()}-${Math.random()}`, time, source, detail }, ...prev].slice(0, 8));
  };

  const stopElapsedTimer = () => {
    if (recordingTimerRef.current !== null) {
      window.clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
  };

  const cleanupRecordingResources = (incrementSession = true) => {
    if (incrementSession) {
      voiceSessionIdRef.current += 1;
    }
    startingVoiceRef.current = false;
    stopElapsedTimer();
    clearHandsFreeTimers();
    activeModeRef.current = 'none';

    const activeRec = recognitionRef.current;
    recognitionRef.current = null;
    if (activeRec) {
      activeRec.onstart = null;
      activeRec.onresult = null;
      activeRec.onerror = null;
      activeRec.onend = null;
      try {
        activeRec.abort();
      } catch {
        // ignore
      }
    }

    const activeMediaRec = mediaRecorderRef.current;
    mediaRecorderRef.current = null;
    if (activeMediaRec) {
      activeMediaRec.ondataavailable = null;
      activeMediaRec.onerror = null;
      activeMediaRec.onstop = null;
      if (activeMediaRec.state !== 'inactive') {
        try {
          activeMediaRec.stop();
        } catch {
          // ignore
        }
      }
    }

    releaseMediaStream(mediaStreamRef.current);
    mediaStreamRef.current = null;
    mediaChunksRef.current = [];

    finalTranscriptRef.current = '';
    interimTranscriptRef.current = '';
    setRecording(false);
    setRecordingMode('none');
    setElapsedSeconds(0);
    setInterimText('');
    setFinalRecognizedText('');
  };

  useEffect(() => {
    isPausedRef.current = state.proactive.paused;
    if (state.proactive.paused) {
      setHandsFree(false);
      cleanupRecordingResources(true);
      stopSpeaking();
      setBotState('idle');
      setConvPhase('PAUSED');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.proactive.paused]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      handsFreeRef.current = false;
      cleanupRecordingResources(true);
      stopSpeaking();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Revoke previous object URL when replaced or unmounted
  useEffect(() => {
    return () => {
      if (recordedAudio?.url) {
        URL.revokeObjectURL(recordedAudio.url);
      }
    };
  }, [recordedAudio]);

  // Abort stale recording cleanly if the user switches languages mid-session
  useEffect(() => {
    if (activeModeRef.current !== 'none' || handsFreeRef.current) {
      setHandsFree(false);
      cleanupRecordingResources(true);
      setBotState('idle');
      setConvPhase('IDLE');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  const speakBubble = (
    text: string,
    stateDuring: BotState = 'speaking',
    options?: { skipAutoListen?: boolean; onFinished?: () => void }
  ) => {
    if (!text.trim()) return;
    lastSpokenRef.current = text;

    // Never leave the microphone listening while Smriti speaks (echo guard)
    if (recognitionRef.current || activeModeRef.current === 'speech_recognition') {
      cleanupRecordingResources(true);
    }

    const finishSpeechTurn = () => {
      options?.onFinished?.();
      if (!mountedRef.current) return;

      const shouldResumeListening =
        !options?.skipAutoListen &&
        handsFreeRef.current &&
        !isPausedRef.current;

      if (shouldResumeListening) {
        setResumedTurnNotice(true);
        setBotState('listening');
        setConvPhase('LISTENING');
        pushDiagnostic('SpeechSynthesis', `Finished speaking; resuming mic after ${ECHO_GUARD_MS}ms echo guard`);
        if (resumeListenTimerRef.current !== null) {
          window.clearTimeout(resumeListenTimerRef.current);
        }
        resumeListenTimerRef.current = window.setTimeout(() => {
          resumeListenTimerRef.current = null;
          if (handsFreeRef.current && !isPausedRef.current && mountedRef.current) {
            void startListeningSession(true);
          }
        }, ECHO_GUARD_MS);
      } else {
        setBotState((prev) => (prev === 'speaking' || prev === 'reassure' ? 'idle' : prev));
        setConvPhase((prev) => (prev === 'SPEAKING' ? 'IDLE' : prev));
      }
    };

    if (!state.proactive.consent.voice || !speechSynthSupported) {
      setBotState('idle');
      if (handsFreeRef.current && !options?.skipAutoListen) {
        setHandsFree(false);
        setConvPhase('IDLE');
        setVoiceNote(
          T(
            'Voice read-aloud is unavailable or turned off in Settings. Showing my reply above — turn on Voice in Settings for hands-free spoken replies.',
            'बोलकर पढ़ना अभी बंद है। ऊपर उत्तर दिख रहा है — लगातार बातचीत के लिए सेटिंग्स में आवाज़ चालू करें।',
            'Voice read-aloud abhi off ya unavailable hai. Upar reply dikh raha hai.'
          )
        );
      }
      options?.onFinished?.();
      return;
    }

    setBotState(stateDuring);
    setConvPhase('SPEAKING');
    speakText(text, lang, state.proactive.speed, finishSpeechTurn);
  };

  const getSceneContent = (): { bubble: string; pose: BotPose; phase: ConversationPhase } => {
    if (state.proactive.paused && scene.id === 'menu') {
      return {
        bubble: T('Check-ins are paused. Tap Resume or talk anytime.', 'हाल-चाल अभी रुके हैं। कभी भी बात करें।', 'Check-ins paused hain. Kabhi bhi baat karein.'),
        pose: 'paused',
        phase: 'PAUSED',
      };
    }

    switch (scene.id) {
      case 'menu':
        return {
          bubble: T('Namaste! What shall we do?', 'नमस्ते! आज क्या करें?', 'Namaste! Aaj kya karein?'),
          pose: 'wave',
          phase: 'IDLE',
        };
      case 'call':
        return {
          bubble: T('Whom do you want to call?', 'आप किसे फ़ोन करना चाहते हैं?', 'Aap kise call karna chahte hain?'),
          pose: 'call',
          phase: 'WAITING_FOR_REPLY',
        };
      case 'callType': {
        const contact = state.emergencyContacts.find((c) => c.roleKey === scene.person) || state.emergencyContacts[0];
        return {
          bubble: `${contact?.name || scene.person}. ${T('Voice call or video call?', 'आवाज़ वाली कॉल या वीडियो कॉल?', 'Voice call ya video call?')}`,
          pose: 'call',
          phase: 'WAITING_FOR_REPLY',
        };
      }
      case 'callGo':
        return {
          bubble:
            scene.kind === 'video'
              ? T('Tap the button. WhatsApp opens. Then press the camera icon.', 'बटन दबाएँ। WhatsApp खुलेगा। फिर कैमरे का निशान दबाएँ।', 'Button dabaiye. WhatsApp khulega. Phir camera icon dabaiye.')
              : T('Tap the big button to call.', 'फ़ोन करने के लिए बड़ा बटन दबाएँ।', 'Call karne ke liye bada button dabaiye.'),
          pose: 'call',
          phase: 'WAITING_FOR_REPLY',
        };
      case 'medicine':
        if (!medicineRoutine && anyMedDoneToday) {
          return {
            bubble: T('Your medicine is already marked as taken today. Please do not take it again.', 'आज की दवा "ले ली" लिखी है। दोबारा न लें।', 'Aaj ki dawai "le li" likhi hai. Dobara mat lijiye.'),
            pose: 'medicine',
            phase: 'WAITING_FOR_REPLY',
          };
        }
        return {
          bubble: T('Have you taken your medicine?', 'क्या आपने दवा ले ली?', 'Kya aapne dawai le li?'),
          pose: 'medicine',
          phase: 'WAITING_FOR_REPLY',
        };
      case 'medDone':
        return {
          bubble: T('Very good. I have noted it.', 'बहुत अच्छा। मैंने लिख लिया।', 'Bahut accha. Maine note kar liya.'),
          pose: 'happy',
          phase: 'IDLE',
        };
      case 'medLater':
        return {
          bubble: T('Okay. Take the medicine your family or doctor set for you. I will remind you in 10 minutes.', 'ठीक है। परिवार या डॉक्टर की बताई दवा लें। 10 मिनट बाद याद दिलाऊँगी।', 'Theek hai. Family ya doctor ki batayi dawai lijiye. 10 min baad yaad dilaungi.'),
          pose: 'medicine',
          phase: 'IDLE',
        };
      case 'medCheck':
        return {
          bubble: T('Please do not take another dose. Let us ask your family first.', 'दूसरी खुराक न लें। पहले परिवार से पूछते हैं।', 'Doosri dose mat lijiye. Pehle family se poochte hain.'),
          pose: 'reassure',
          phase: 'WAITING_FOR_REPLY',
        };
      case 'walk':
        return {
          bubble: T('Shall we go for the evening walk?', 'शाम की सैर पर चलें?', 'Shaam ki sair par chalein?'),
          pose: 'walk',
          phase: 'WAITING_FOR_REPLY',
        };
      case 'walking':
        return {
          bubble: T('Take your phone with you and tell someone at home. I am with you.', 'फ़ोन साथ रखें और घर पर बता दें। मैं साथ हूँ।', 'Phone saath rakhein aur ghar par bata dein. Main saath hoon.'),
          pose: 'walk',
          phase: 'WAITING_FOR_REPLY',
        };
      case 'welcome':
        return {
          bubble: T('Welcome home. Well done on your walk.', 'घर पर स्वागत है। बहुत अच्छी सैर रही।', 'Welcome home. Bahut acchi sair rahi.'),
          pose: 'happy',
          phase: 'IDLE',
        };
      case 'okLater':
        return {
          bubble: T('Okay. I will remind you in 10 minutes.', 'ठीक है। 10 मिनट बाद याद दिलाऊँगी।', 'Theek hai. 10 minute baad yaad dilaungi.'),
          pose: 'wave',
          phase: 'IDLE',
        };
      case 'home':
        return {
          bubble: T('Do not worry. Stand somewhere safe. Open the map, or show this card to someone.', 'घबराइए मत। सुरक्षित जगह रुकें। नक्शा खोलें या यह कार्ड किसी को दिखाएँ।', 'Ghabraiye mat. Safe jagah rukein. Map kholein ya yeh card kisi ko dikhayein.'),
          pose: 'home',
          phase: 'WAITING_FOR_REPLY',
        };
      case 'sos':
        return {
          bubble: T('I am with you. Stay where you are. You can call family or see the way home.', 'मैं साथ हूँ। वहीं रुकें। परिवार को फ़ोन करें या घर का रास्ता देखें।', 'Main saath hoon. Wahin rukein. Family ko call karein ya ghar ka raasta dekhein.'),
          pose: 'reassure',
          phase: 'ESCALATING',
        };
      case 'more':
        return {
          bubble: T('What would you like to know?', 'आप क्या जानना चाहेंगे?', 'Aap kya jaanna chahenge?'),
          pose: 'wave',
          phase: 'WAITING_FOR_REPLY',
        };
      case 'quiet':
        return {
          bubble: T('Okay. I’ll give you some quiet time.', 'ठीक है। आप आराम करें।', 'Theek hai. Aap aaram karein.'),
          pose: 'sleep',
          phase: 'PAUSED',
        };
      case 'answer':
        return {
          bubble: scene.result.text,
          pose: scene.result.pose,
          phase: scene.result.convState,
        };
    }
  };

  const current = getSceneContent();
  const effectivePose = botState === 'listening' ? 'listening' : botState === 'thinking' ? 'idle' : current.pose;
  const effectiveConv: ConversationPhase = (() => {
    if (state.proactive.paused) return 'PAUSED';
    if (botState === 'error') return 'ERROR';
    if (botState === 'listening') return 'LISTENING';
    if (botState === 'thinking') return 'PROCESSING';
    if (botState === 'speaking' || botState === 'reassure') return 'SPEAKING';
    if (
      convPhase === 'PAUSED' ||
      convPhase === 'ERROR' ||
      convPhase === 'SPEAKING' ||
      convPhase === 'PROCESSING' ||
      convPhase === 'LISTENING'
    ) {
      return convPhase;
    }
    return 'IDLE';
  })();

  const goScene = (next: StageScene, spokenOverride?: string, userChoiceText?: string) => {
    setScene(next);
    setConvPhase('SPEAKING');
    const dummy = (() => {
      if (next.id === 'answer') return next.result.text;
      if (next.id === 'medDone') return T('Very good. I have noted it.', 'बहुत अच्छा। मैंने लिख लिया।', 'Bahut accha. Note kar liya.');
      if (next.id === 'home') return T('Do not worry. Stand somewhere safe. Show this home card or call family.', 'घबराइए मत। सुरक्षित जगह रुकें। यह होम कार्ड दिखाएँ।', 'Ghabraiye mat. Safe jagah rukein.');
      return spokenOverride || '';
    })();
    if (dummy) {
      speakBubble(dummy, next.id === 'medCheck' || next.id === 'sos' ? 'reassure' : 'speaking');
    } else {
      setConvPhase('IDLE');
    }
    if (userChoiceText && dummy) {
      onLogChat(userChoiceText, dummy);
    }
  };

  const handleVoiceQuery = async (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    // Display recognized speech visibly BEFORE generating the response
    setHeardText(clean);
    setFinalRecognizedText('');
    setInterimText('');
    setVoiceNote('');
    setResumedTurnNotice(false);
    setBotState('thinking');
    setConvPhase('PROCESSING');

    // Brief yield so the user sees "You said: ..." & Thinking state before reply renders
    await new Promise<void>((resolve) => window.setTimeout(resolve, 140));

    const res = await processUserMessage(clean, state, lastAssistantIntentRef.current);
    lastAssistantIntentRef.current = res.id;

    if (res.repeat) {
      const toRepeat = lastSpokenRef.current || current.bubble;
      speakBubble(toRepeat, 'speaking');
      if (!state.proactive.consent.voice) {
        setVoiceNote(
          T(
            'Voice read-aloud is turned off in Settings — showing last response above.',
            'सेटिंग्स में बोलकर पढ़ना बंद है — अंतिम उत्तर ऊपर दिख रहा है।',
            'Voice read-aloud Settings mein off hai — last response upar dikh raha hai.'
          )
        );
      }
      return;
    }

    if (res.endConversation || res.stop) {
      setHandsFree(false);
      cleanupRecordingResources(true);
      onLogChat(clean, res.text);
      if (res.stop) {
        stopSpeaking();
        setScene({ id: 'quiet' });
        setBotState('idle');
        setConvPhase('PAUSED');
        return;
      }
      setScene({ id: 'answer', result: res });
      speakBubble(res.text, 'speaking', {
        skipAutoListen: true,
        onFinished: () => {
          setBotState('idle');
          setConvPhase('IDLE');
        },
      });
      return;
    }

    if (res.newReminder) {
      onCreateReminderFromVoice(res.newReminder);
    }

    if (res.navigateTab && res.navigateTab !== 'home') {
      setHandsFree(false);
      onLogChat(clean, res.text);
      speakBubble(res.text, 'speaking', { skipAutoListen: true });
      onNavigate(res.navigateTab);
      return;
    }

    if (res.openStageScene === 'call') {
      setScene({ id: 'call' });
      onLogChat(clean, res.text);
      speakBubble(res.text, 'speaking');
      return;
    }

    setScene({ id: 'answer', result: res });
    onLogChat(clean, res.text);
    speakBubble(res.text, res.pose === 'reassure' ? 'reassure' : 'speaking', {
      skipAutoListen: Boolean(res.emergency),
    });

    if (res.emergency) {
      setHandsFree(false);
      onOpenSos();
    }
  };

  const startMaxDurationTimer = (sessionId: number, onMaxReached: () => void) => {
    stopElapsedTimer();
    recordingStartedAtRef.current = Date.now();
    setElapsedSeconds(0);
    recordingTimerRef.current = window.setInterval(() => {
      if (sessionId !== voiceSessionIdRef.current) {
        stopElapsedTimer();
        return;
      }
      const secs = Math.floor((Date.now() - recordingStartedAtRef.current) / 1000);
      setElapsedSeconds(secs);
      if (secs >= MAX_RECORDING_SECONDS) {
        stopElapsedTimer();
        onMaxReached();
      }
    }, 300);
  };

  const stopActiveRecordingManually = () => {
    if (activeModeRef.current === 'speech_recognition' && recognitionRef.current) {
      pushDiagnostic('SpeechRecognition', 'Manual stop requested by user');
      try {
        recognitionRef.current.stop();
      } catch {
        cleanupRecordingResources(true);
        setBotState('idle');
      }
      return;
    }

    if (
      (activeModeRef.current === 'media_recorder_stt' || activeModeRef.current === 'audio_test') &&
      mediaRecorderRef.current
    ) {
      pushDiagnostic('MediaRecorder', 'Manual stop requested by user');
      if (mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          cleanupRecordingResources(true);
          setBotState('idle');
        }
      }
      return;
    }

    cleanupRecordingResources(true);
  };

  /**
   * Captures microphone audio via MediaRecorder ONLY when:
   * - `purpose === 'stt_backend'` (an explicit VITE_STT_ENDPOINT transcription server is configured), OR
   * - `purpose === 'audio_test'` (the user explicitly clicked "Test Mic Audio Only", clearly labeled as NOT transcribing speech).
   * Never sets botState='listening' or convPhase='LISTENING' when no local SpeechRecognition is running.
   */
  const startMediaRecorderCapture = async (
    sessionId: number,
    purpose: 'stt_backend' | 'audio_test',
    triggerReason: string
  ) => {
    if (sessionId !== voiceSessionIdRef.current) return;

    if (!isMediaRecorderSupported()) {
      erroredSessionRef.current = sessionId;
      cleanupRecordingResources(false);
      setBotState('error');
      setConvPhase('ERROR');
      setTypeOpen(true);
      pushDiagnostic('MediaRecorder', `Unavailable (getUserMedia/MediaRecorder unsupported; reason=${triggerReason})`);
      setVoiceNote(
        T(
          'Microphone audio recording is unavailable in this browser. Please check browser permissions or type your message below.',
          'इस ब्राउज़र में माइक्रोफ़ोन ऑडियो रिकॉर्डिंग उपलब्ध नहीं है। कृपया नीचे लिखकर बात करें।',
          'Is browser mein microphone audio recording available nahi hai. Neeche type karein.'
        )
      );
      return;
    }

    try {
      pushDiagnostic('MediaRecorder', `Starting audio capture (purpose=${purpose}, reason=${triggerReason})`);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      if (sessionId !== voiceSessionIdRef.current) {
        releaseMediaStream(stream);
        return;
      }

      mediaStreamRef.current = stream;
      mediaChunksRef.current = [];
      const mimeType = pickBestAudioMimeType();
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      const nextMode = purpose === 'stt_backend' ? 'media_recorder_stt' : 'audio_test';
      activeModeRef.current = nextMode;

      recorder.ondataavailable = (ev) => {
        if (sessionId !== voiceSessionIdRef.current) return;
        if (ev.data && ev.data.size > 0) {
          mediaChunksRef.current.push(ev.data);
        }
      };

      recorder.onerror = () => {
        if (sessionId !== voiceSessionIdRef.current) return;
        erroredSessionRef.current = sessionId;
        pushDiagnostic('MediaRecorder', 'MediaRecorder hardware error');
        cleanupRecordingResources(false);
        setBotState('error');
        setConvPhase('ERROR');
        setTypeOpen(true);
        setVoiceNote(
          T(
            'Microphone recording failed. Please check your microphone or type your message below.',
            'माइक्रोफ़ोन रिकॉर्डिंग विफल हुई। कृपया अपना माइक जाँचें या नीचे लिखें।',
            'Microphone recording fail ho gayi. Mic check karein ya neeche type karein.'
          )
        );
      };

      recorder.onstop = async () => {
        if (sessionId !== voiceSessionIdRef.current) {
          releaseMediaStream(stream);
          return;
        }

        stopElapsedTimer();
        const durationSeconds = Math.max(
          0.1,
          Number(((Date.now() - recordingStartedAtRef.current) / 1000).toFixed(1))
        );
        const chunks = [...mediaChunksRef.current];
        const finalMime = recorder.mimeType || mimeType || 'audio/webm';

        releaseMediaStream(stream);
        mediaStreamRef.current = null;
        mediaRecorderRef.current = null;
        activeModeRef.current = 'none';
        setRecording(false);
        setRecordingMode('none');
        setElapsedSeconds(0);

        if (!chunks.length) {
          pushDiagnostic('MediaRecorder', 'Stopped with 0 bytes recorded');
          setBotState('error');
          setConvPhase('ERROR');
          setVoiceNote(
            T(
              'No audio data was captured from the microphone. Please check your mic or type below.',
              'माइक्रोफ़ोन से कोई ऑडियो रिकॉर्ड नहीं हुआ। कृपया अपना माइक जाँचें या नीचे लिखें।',
              'Microphone se audio record nahi hua. Mic check karein ya neeche type karein.'
            )
          );
          return;
        }

        const blob = new Blob(chunks, { type: finalMime });
        const url = URL.createObjectURL(blob);
        const kb = Math.max(1, Math.round(blob.size / 1024));
        setRecordedAudio({ blob, url, mimeType: finalMime, durationSeconds });
        pushDiagnostic('MediaRecorder', `Captured ${durationSeconds}s (${kb} KB, ${finalMime}); mic stream released`);

        if (purpose === 'audio_test') {
          setBotState('idle');
          setConvPhase('IDLE');
          setVoiceNote(
            T(
              `Microphone audio test succeeded (${durationSeconds}s, ${kb} KB recorded below). Note: this test records audio only and does not convert speech to text — use Retry Voice (Chrome/Edge online) or Type below to chat with Smriti.`,
              `माइक्रोफ़ोन ऑडियो जाँच सफल रही (${durationSeconds}s, ${kb} KB रिकॉर्ड हुआ)। ध्यान दें: यह केवल ऑडियो रिकॉर्डिंग है, इससे बोलकर कमांड नहीं चलती — बात करने के लिए Retry Voice या नीचे टाइप उपयोग करें।`,
              `Mic audio test ok (${durationSeconds}s, ${kb} KB). Note: yeh sirf audio recording hai, speech-to-text nahi karta — baat karne ke liye Retry Voice ya Type use karein.`
            )
          );
          return;
        }

        // Only reaches here when VITE_STT_ENDPOINT is explicitly configured
        setBotState('thinking');
        setConvPhase('PROCESSING');
        const sttResult = await transcribeWithOptionalBackend(blob, lang);

        if (sessionId !== voiceSessionIdRef.current) return;

        if (sttResult.ok && sttResult.transcript) {
          pushDiagnostic('STTBackend', `Transcribed: "${sttResult.transcript}"`);
          processedSessionRef.current = sessionId;
          await handleVoiceQuery(sttResult.transcript);
          return;
        }

        pushDiagnostic('STTBackend', `STT backend failed (${sttResult.reason || 'unavailable'})`);
        setTypeOpen(true);
        setBotState('error');
        setConvPhase('ERROR');
        setVoiceNote(
          T(
            `Audio recorded (${durationSeconds}s, ${kb} KB), but speech-to-text transcription failed (${sttResult.reason || 'unavailable'}). Play back your recording below or type your message.`,
            `ऑडियो रिकॉर्ड हुआ (${durationSeconds}s, ${kb} KB), लेकिन स्पीच-टू-टेक्स्ट सेवा से त्रुटि (${sttResult.reason || 'unavailable'}) मिली। कृपया नीचे टाइप करें।`,
            `Audio record hua (${durationSeconds}s), par STT transcription fail ho gaya (${sttResult.reason || 'unavailable'}). Neeche type karein.`
          )
        );
      };

      setRecording(true);
      setRecordingMode(nextMode);
      if (purpose === 'audio_test') {
        setBotState('idle');
        setConvPhase('IDLE');
        setVoiceNote(
          T(
            'Audio recording test only (does not transcribe speech or listen for commands). Tap "Stop Audio Test" when done.',
            'केवल ऑडियो रिकॉर्डिंग जाँच चालू है (यह बोलकर कमांड नहीं समझती)। पूरा होने पर "Stop Audio Test" दबाएँ।',
            'Audio recording test active hai (speech-to-text nahi hai). Poora hone par "Stop Audio Test" dabayein.'
          )
        );
      } else {
        setBotState('thinking');
        setConvPhase('PROCESSING');
        setVoiceNote(
          T(
            'Recording audio to send to your configured speech-to-text server — tap "Stop & Transcribe" when finished.',
            'आपके STT सर्वर के लिए ऑडियो रिकॉर्ड हो रहा है — बोलकर "Stop & Transcribe" दबाएँ।',
            'Configured STT server ke liye audio record ho raha hai — bolkar "Stop & Transcribe" dabayein.'
          )
        );
      }

      startMaxDurationTimer(sessionId, () => {
        pushDiagnostic('MediaRecorder', `Reached ${MAX_RECORDING_SECONDS}s max duration; stopping`);
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
        }
      });

      recorder.start(250);
      pushDiagnostic('MediaRecorder', `Started (${finalMimeLabel(mimeType)})`);
    } catch (err) {
      if (sessionId !== voiceSessionIdRef.current) return;
      erroredSessionRef.current = sessionId;
      const errName = err instanceof DOMException ? err.name : 'UnknownError';
      pushDiagnostic('MediaRecorder', `getUserMedia failed: ${errName}`);
      cleanupRecordingResources(false);
      setBotState('error');
      setConvPhase('ERROR');
      setTypeOpen(true);

      if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
        setVoiceNote(
          T(
            'Microphone permission was denied. Allow microphone access in your browser address bar or type below.',
            'माइक्रोफ़ोन की अनुमति नहीं मिली। ब्राउज़र में माइक अनुमति दें या नीचे लिखें।',
            'Microphone permission denied hai. Browser settings mein mic allow karein ya neeche type karein.'
          )
        );
      } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
        setVoiceNote(
          T(
            'No microphone device was found. Connect a microphone or type your message below.',
            'कोई माइक्रोफ़ोन डिवाइस नहीं मिला। कृपया माइक जोड़ें या नीचे टाइप करें।',
            'Koi microphone device nahi mila. Mic lagayein ya neeche type karein.'
          )
        );
      } else {
        setVoiceNote(
          T(
            `Could not access microphone (${errName}). Another app may be using it — you can type below.`,
            `माइक्रोफ़ोन उपलब्ध नहीं (${errName})। कृपया नीचे टाइप करें।`,
            `Microphone error (${errName}). Neeche type karein.`
          )
        );
      }
    }
  };

  const finalMimeLabel = (mime: string) => mime || 'browser-default';

  const startListeningSession = async (isAutoContinue = false, overrideLangCode?: string) => {
    if (!mountedRef.current || isPausedRef.current || startingVoiceRef.current) return;
    startingVoiceRef.current = true;

    try {
      if (!isAutoContinue) {
        stopSpeaking();
        triedEnUsFallbackRef.current = false;
      }

      // Clear any previous recognition/media session before creating a fresh one
      cleanupRecordingResources(true);
      startingVoiceRef.current = true; // restore lock cleared by cleanupRecordingResources
      setRecordedAudio(null);
      if (!isAutoContinue) {
        setVoiceNote('');
      }
      const sessionId = voiceSessionIdRef.current;

      if (!isVoiceSecureContext()) {
        setHandsFree(false);
        erroredSessionRef.current = sessionId;
        startingVoiceRef.current = false;
        setBotState('error');
        setConvPhase('ERROR');
        setTypeOpen(true);
        pushDiagnostic('SpeechRecognition', 'Blocked: insecure HTTP origin (requires HTTPS or http://localhost)');
        setVoiceNote(
          T(
            'Speech-to-text is unavailable because this page is not running on HTTPS or http://localhost. Open http://localhost or HTTPS, or type your message below.',
            'स्पीच-टू-टेक्स्ट केवल HTTPS या http://localhost पर काम करता है। कृपया http://localhost खोलें या नीचे लिखें।',
            'Speech-to-text ke liye HTTPS ya http://localhost zaroori hai. Type karke baat karein.'
          )
        );
        return;
      }

      const SpeechRec = getSpeechRecognitionCtor();
      if (!SpeechRec) {
        startingVoiceRef.current = false;
        if (sttEndpointConfigured) {
          setHandsFree(false);
          pushDiagnostic('SpeechRecognition', 'Unsupported; using configured STT backend via MediaRecorder');
          void startMediaRecorderCapture(sessionId, 'stt_backend', 'unsupported');
          return;
        }
        setHandsFree(false);
        erroredSessionRef.current = sessionId;
        setBotState('error');
        setConvPhase('ERROR');
        setTypeOpen(true);
        pushDiagnostic('SpeechRecognition', 'Web Speech API SpeechRecognition unsupported in this browser');
        setVoiceNote(
          T(
            'Speech-to-text is unavailable in this browser (Web Speech Recognition is not supported here). Use Google Chrome or Microsoft Edge over HTTPS/localhost, or type your message below.',
            'इस ब्राउज़र में स्पीच-टू-टेक्स्ट उपलब्ध नहीं है। कृपया Google Chrome या Microsoft Edge का उपयोग करें, या नीचे लिखकर बात करें।',
            'Is browser mein SpeechRecognition supported nahi hai. Google Chrome ya Edge use karein, ya neeche type karein.'
          )
        );
        return;
      }

      if (!isAutoContinue) {
        const perm = await verifyMicrophonePermission();
        if (sessionId !== voiceSessionIdRef.current || !mountedRef.current || isPausedRef.current) {
          startingVoiceRef.current = false;
          return;
        }
        if (!perm.ok) {
          setHandsFree(false);
          erroredSessionRef.current = sessionId;
          startingVoiceRef.current = false;
          setBotState('error');
          setConvPhase('ERROR');
          setTypeOpen(true);
          pushDiagnostic('SpeechRecognition', `Microphone check failed: ${perm.reason}`);
          setVoiceNote(
            perm.reason === 'denied'
              ? T(
                  'Microphone permission was denied. Allow microphone access in your browser address bar, click Retry Voice, or type below.',
                  'माइक्रोफ़ोन की अनुमति नहीं मिली। ब्राउज़र में माइक अनुमति दें, Retry Voice दबाएँ, या नीचे लिखें।',
                  'Microphone permission denied hai. Browser address bar mein mic allow karein ya neeche type karein.'
                )
              : perm.reason === 'not_found'
                ? T(
                    'No microphone device was detected. Connect a microphone, click Retry Voice, or type below.',
                    'कोई माइक्रोफ़ोन नहीं मिला। माइक जोड़ें, Retry Voice दबाएँ, या नीचे लिखें।',
                    'Koi microphone device nahi mila. Mic lagayein ya neeche type karein.'
                  )
                : T(
                    'Could not access the microphone because another app may be using it. Free the mic and click Retry Voice, or type below.',
                    'माइक्रोफ़ोन अभी उपलब्ध नहीं है। कृपया दूसरे ऐप से हटाकर Retry Voice दबाएँ या नीचे लिखें।',
                    'Microphone busy ya unavailable hai. Retry Voice dabayein ya neeche type karein.'
                  )
          );
          return;
        }
      }

      if (sessionId !== voiceSessionIdRef.current || !mountedRef.current || isPausedRef.current) {
        startingVoiceRef.current = false;
        return;
      }

      const rec = new SpeechRec();
      recognitionRef.current = rec;
      activeModeRef.current = 'speech_recognition';
      finalTranscriptRef.current = '';
      interimTranscriptRef.current = '';
      const targetLang = overrideLangCode || (lang === 'hi' ? 'hi-IN' : 'en-IN');
      rec.lang = targetLang;
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 1;

      const commitRecognizedTurn = () => {
        if (sessionId !== voiceSessionIdRef.current || processedSessionRef.current === sessionId) return;
        const captured = finalTranscriptRef.current.trim();
        if (!captured) return;
        processedSessionRef.current = sessionId;
        consecutiveNoSpeechRef.current = 0;
        pushDiagnostic('SpeechRecognition', `Utterance settled: "${captured}"`);
        cleanupRecordingResources(false);
        void handleVoiceQuery(captured);
      };

      rec.onstart = () => {
        startingVoiceRef.current = false;
        if (sessionId !== voiceSessionIdRef.current || activeModeRef.current !== 'speech_recognition') return;
        setRecording(true);
        setRecordingMode('speech_recognition');
        setBotState('listening');
        setConvPhase('LISTENING');
        if (!isAutoContinue) {
          setVoiceNote('');
        }
        setFinalRecognizedText('');
        setInterimText('');
        pushDiagnostic('SpeechRecognition', `Started (${targetLang}, continuous=true, handsFree=${handsFreeRef.current})`);
        startMaxDurationTimer(sessionId, () => {
          pushDiagnostic('SpeechRecognition', `Reached ${MAX_RECORDING_SECONDS}s max duration; settling`);
          if (finalTranscriptRef.current.trim()) {
            commitRecognizedTurn();
            return;
          }
          try {
            recognitionRef.current?.stop();
          } catch {
            // ignore
          }
        });
      };

      rec.onresult = (event) => {
        if (sessionId !== voiceSessionIdRef.current || activeModeRef.current !== 'speech_recognition') return;
        let nextFinal = finalTranscriptRef.current;
        let nextInterim = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const textPiece = result[0]?.transcript || '';
          if (result.isFinal) {
            nextFinal = `${nextFinal} ${textPiece}`.trim();
          } else {
            nextInterim = `${nextInterim} ${textPiece}`.trim();
          }
        }

        finalTranscriptRef.current = nextFinal;
        interimTranscriptRef.current = nextInterim;
        setFinalRecognizedText(nextFinal);
        setInterimText(nextInterim);
        setResumedTurnNotice(false);

        if (utteranceCommitTimerRef.current !== null) {
          window.clearTimeout(utteranceCommitTimerRef.current);
          utteranceCommitTimerRef.current = null;
        }

        if (nextFinal.trim()) {
          consecutiveNoSpeechRef.current = 0;
          pushDiagnostic('SpeechRecognition', `Final segment captured (${nextFinal.length} chars)`);
          if (!nextInterim.trim() && handsFreeRef.current) {
            utteranceCommitTimerRef.current = window.setTimeout(() => {
              utteranceCommitTimerRef.current = null;
              commitRecognizedTurn();
            }, UTTERANCE_SETTLE_MS);
          }
        }
      };

      rec.onerror = (event) => {
        startingVoiceRef.current = false;
        if (sessionId !== voiceSessionIdRef.current || activeModeRef.current !== 'speech_recognition') return;
        pushDiagnostic('SpeechRecognition', `Error event: ${event.error}`);

        if (event.error === 'aborted') {
          return;
        }

        // Preserve any captured final speech before reporting an error
        const preservedFinal = finalTranscriptRef.current.trim();
        if (preservedFinal && processedSessionRef.current !== sessionId) {
          processedSessionRef.current = sessionId;
          cleanupRecordingResources(false);
          void handleVoiceQuery(preservedFinal);
          return;
        }

        // Retry once with standard en-US if browser rejects en-IN language pack
        if (
          event.error === 'language-not-supported' &&
          !overrideLangCode &&
          lang !== 'hi' &&
          !triedEnUsFallbackRef.current
        ) {
          triedEnUsFallbackRef.current = true;
          erroredSessionRef.current = sessionId;
          cleanupRecordingResources(false);
          pushDiagnostic('SpeechRecognition', 'en-IN unsupported; retrying once with en-US');
          void startListeningSession(isAutoContinue, 'en-US');
          return;
        }

        // On network or service errors: ONLY use MediaRecorder when a real STT backend exists.
        // Otherwise fail honestly and DO NOT pretend MediaRecorder is listening/transcribing.
        if (
          event.error === 'network' ||
          event.error === 'service-not-allowed' ||
          event.error === 'language-not-supported'
        ) {
          if (sttEndpointConfigured) {
            setHandsFree(false);
            stopElapsedTimer();
            clearHandsFreeTimers();
            rec.onstart = null;
            rec.onresult = null;
            rec.onerror = null;
            rec.onend = null;
            recognitionRef.current = null;
            activeModeRef.current = 'none';
            try {
              rec.abort();
            } catch {
              // ignore
            }
            void startMediaRecorderCapture(sessionId, 'stt_backend', event.error);
            return;
          }

          setHandsFree(false);
          erroredSessionRef.current = sessionId;
          cleanupRecordingResources(false);
          setBotState('error');
          setConvPhase('ERROR');
          setTypeOpen(true);

          if (event.error === 'network') {
            setVoiceNote(
              T(
                'Speech-to-text is unavailable (browser speech service network error). Chrome/Edge built-in SpeechRecognition needs an active connection to browser speech servers and may fail offline, in Brave, or behind a firewall/VPN. Tap Retry Voice in Chrome/Edge online or type below.',
                'ब्राउज़र की स्पीच-टू-टेक्स्ट सेवा नेटवर्क से जुड़ नहीं पा रही है (network error)। Chrome/Edge की अंतर्निर्मित आवाज़ पहचान को इंटरनेट सेवा चाहिए होती है। कृपया इंटरनेट/Chrome जाँचकर Retry Voice दबाएँ या नीचे लिखें।',
                'Speech-to-text unavailable hai (browser speech service network error). Chrome/Edge mein active internet chahiye hota hai — Retry Voice dabayein ya neeche type karein.'
              )
            );
          } else if (event.error === 'service-not-allowed') {
            setVoiceNote(
              T(
                'Browser speech-to-text service was blocked (service-not-allowed). Enable speech recognition permissions in Chrome/Edge or type your message below.',
                'ब्राउज़र की स्पीच-टू-टेक्स्ट सेवा अवरुद्ध है (service-not-allowed)। कृपया ब्राउज़र सेटिंग्स जाँचें या नीचे लिखें।',
                'Browser speech service blocked hai (service-not-allowed). Settings check karein ya neeche type karein.'
              )
            );
          } else {
            setVoiceNote(
              T(
                `Speech recognition language (${targetLang}) is unavailable in this browser. Switch language, tap Retry Voice, or type below.`,
                `इस ब्राउज़र में भाषा (${targetLang}) की आवाज़ पहचान उपलब्ध नहीं है। कृपया Retry Voice दबाएँ या नीचे लिखें।`,
                `Voice language (${targetLang}) supported nahi hai. Retry Voice dabayein ya neeche type karein.`
              )
            );
          }
          return;
        }

        // Prevent infinite loop when silent in hands-free mode: allow max 2 gentle retries, then ask calmly
        if (event.error === 'no-speech' && handsFreeRef.current && !isPausedRef.current) {
          erroredSessionRef.current = sessionId;
          cleanupRecordingResources(false);
          consecutiveNoSpeechRef.current += 1;
          if (consecutiveNoSpeechRef.current <= MAX_HANDS_FREE_EMPTY_RETRIES) {
            pushDiagnostic('SpeechRecognition', `Hands-free no-speech retry ${consecutiveNoSpeechRef.current}/${MAX_HANDS_FREE_EMPTY_RETRIES}`);
            resumeListenTimerRef.current = window.setTimeout(() => {
              resumeListenTimerRef.current = null;
              if (handsFreeRef.current && !isPausedRef.current && mountedRef.current) {
                void startListeningSession(true);
              }
            }, 350);
            return;
          }
          setHandsFree(false);
          setBotState('reassure');
          setConvPhase('IDLE');
          setVoiceNote(
            T(
              'Are you still there? I did not hear speech. Tap Start Conversation whenever you want to talk again.',
              'क्या आप वहीं हैं? आवाज़ सुनाई नहीं दी। जब भी बात करनी हो "बातचीत शुरू करें" दबाएँ।',
              'Kya aap wahin hain? Aawaz nahi aayi. Jab bhi baat karni ho "Start Conversation" dabayein.'
            )
          );
          return;
        }

        setHandsFree(false);
        erroredSessionRef.current = sessionId;
        cleanupRecordingResources(false);
        setBotState('error');
        setConvPhase('ERROR');

        if (event.error === 'not-allowed') {
          setTypeOpen(true);
          setVoiceNote(
            T(
              'Microphone permission was denied. Allow microphone access in your browser address bar, click Retry Voice, or type below.',
              'माइक्रोफ़ोन की अनुमति नहीं मिली। ब्राउज़र में माइक अनुमति दें, Retry Voice दबाएँ, या नीचे लिखें।',
              'Microphone permission denied hai. Browser settings mein mic allow karein ya neeche type karein.'
            )
          );
        } else if (event.error === 'audio-capture') {
          setTypeOpen(true);
          setVoiceNote(
            T(
              'No working microphone was detected. Check your microphone connection, click Retry Voice, or type below.',
              'कोई सक्रिय माइक्रोफ़ोन नहीं मिला। कृपया माइक जांचें, Retry Voice दबाएँ, या नीचे लिखें।',
              'Microphone detect nahi hua. Mic check karein ya neeche type karein.'
            )
          );
        } else if (event.error === 'no-speech') {
          setVoiceNote(
            T(
              'No speech was heard. Tap Retry Voice and speak clearly, or type below.',
              'कोई आवाज़ सुनाई नहीं दी। कृपया Retry Voice दबाएँ या नीचे लिखें।',
              'Koi aawaz sunai nahi di. Retry Voice dabayein ya neeche type karein.'
            )
          );
        } else {
          setTypeOpen(true);
          setVoiceNote(
            T(
              `Speech-to-text unavailable (${event.error}). Tap Retry Voice or type your message below.`,
              `स्पीच-टू-टेक्स्ट उपलब्ध नहीं (${event.error})। कृपया Retry Voice दबाएँ या नीचे लिखें।`,
              `Speech-to-text error (${event.error}). Retry Voice dabayein ya neeche type karein.`
            )
          );
        }
      };

      rec.onend = () => {
        startingVoiceRef.current = false;
        if (sessionId !== voiceSessionIdRef.current || activeModeRef.current !== 'speech_recognition') return;
        stopElapsedTimer();
        clearHandsFreeTimers();
        recognitionRef.current = null;
        activeModeRef.current = 'none';
        setRecording(false);
        setRecordingMode('none');
        setElapsedSeconds(0);

        if (processedSessionRef.current === sessionId || erroredSessionRef.current === sessionId) {
          return;
        }

        const finalText = finalTranscriptRef.current.trim();
        finalTranscriptRef.current = '';
        interimTranscriptRef.current = '';
        setInterimText('');
        setFinalRecognizedText('');

        if (finalText) {
          processedSessionRef.current = sessionId;
          consecutiveNoSpeechRef.current = 0;
          pushDiagnostic('SpeechRecognition', `Ended with final transcript: "${finalText}"`);
          void handleVoiceQuery(finalText);
          return;
        }

        if (handsFreeRef.current && !isPausedRef.current) {
          consecutiveNoSpeechRef.current += 1;
          if (consecutiveNoSpeechRef.current <= MAX_HANDS_FREE_EMPTY_RETRIES) {
            pushDiagnostic('SpeechRecognition', `Ended silently; hands-free retry ${consecutiveNoSpeechRef.current}/${MAX_HANDS_FREE_EMPTY_RETRIES}`);
            resumeListenTimerRef.current = window.setTimeout(() => {
              resumeListenTimerRef.current = null;
              if (handsFreeRef.current && !isPausedRef.current && mountedRef.current) {
                void startListeningSession(true);
              }
            }, 350);
            return;
          }
          setHandsFree(false);
          setBotState('reassure');
          setConvPhase('IDLE');
          setVoiceNote(
            T(
              'Are you still there? Tap Start Conversation whenever you are ready to talk again.',
              'क्या आप वहीं हैं? जब भी फिर बात करनी हो "बातचीत शुरू करें" दबाएँ।',
              'Kya aap wahin hain? Jab bhi baat karni ho "Start Conversation" dabayein.'
            )
          );
          return;
        }

        pushDiagnostic('SpeechRecognition', 'Ended with empty final transcript (ignored)');
        setBotState('error');
        setConvPhase('ERROR');
        setVoiceNote(
          T(
            'No speech was recognized. Tap Retry Voice and speak clearly, or type below.',
            'कोई स्पष्ट वाक्य सुनाई नहीं दिया। कृपया Retry Voice दबाएँ या नीचे लिखें।',
            'Koi clear speech recognize nahi hui. Retry Voice dabayein ya neeche type karein.'
          )
        );
      };

      rec.start();
    } catch {
      startingVoiceRef.current = false;
      setHandsFree(false);
      erroredSessionRef.current = voiceSessionIdRef.current;
      cleanupRecordingResources(false);
      setBotState('error');
      setConvPhase('ERROR');
      setTypeOpen(true);
      pushDiagnostic('SpeechRecognition', 'start() threw synchronously; speech recognition could not start');
      setVoiceNote(
        T(
          'Speech recognition could not start in this browser. Tap Retry Voice in Chrome/Edge on localhost/HTTPS, or type your message below.',
          'इस ब्राउज़र में आवाज़ पहचान शुरू नहीं हो सकी। कृपया Retry Voice दबाएँ या नीचे लिखकर बात करें।',
          'Speech recognition start nahi ho saki. Retry Voice dabayein ya neeche type karein.'
        )
      );
    }
  };

  const handleRetryVoice = () => {
    if (state.proactive.paused) {
      onTogglePause();
    }
    consecutiveNoSpeechRef.current = 0;
    triedEnUsFallbackRef.current = false;
    setVoiceNote('');
    setBotState('idle');
    setConvPhase('IDLE');
    setHandsFree(true);
    void startListeningSession(false);
  };

  const handleAudioOnlyMicTest = () => {
    setHandsFree(false);
    stopSpeaking();
    cleanupRecordingResources(true);
    setRecordedAudio(null);
    void startMediaRecorderCapture(voiceSessionIdRef.current, 'audio_test', 'manual_diagnostic_test');
  };

  const handleMicToggle = () => {
    // If hands-free conversation or recording is active, tapping the main toggle cleanly ends conversation/recording
    if (handsFreeRef.current || recording) {
      const capturedWhileListening = finalTranscriptRef.current.trim();
      setHandsFree(false);
      stopSpeaking();
      if (activeModeRef.current === 'media_recorder_stt' || activeModeRef.current === 'audio_test') {
        stopActiveRecordingManually();
        return;
      }
      if (capturedWhileListening && activeModeRef.current === 'speech_recognition') {
        processedSessionRef.current = voiceSessionIdRef.current;
        cleanupRecordingResources(true);
        void handleVoiceQuery(capturedWhileListening);
        return;
      }
      cleanupRecordingResources(true);
      setBotState('idle');
      setConvPhase('IDLE');
      setVoiceNote(
        T(
          'Conversation ended. Tap Start Conversation whenever you want to talk again.',
          'बातचीत समाप्त हुई। फिर बात करने के लिए "बातचीत शुरू करें" दबाएँ।',
          'Conversation ended. Phir baat karne ke liye "Start Conversation" dabayein.'
        )
      );
      return;
    }

    if (state.proactive.paused) {
      onTogglePause();
    }
    consecutiveNoSpeechRef.current = 0;
    setHandsFree(true);
    void startListeningSession(false);
  };

  const contactForRole = (roleKey: 'daughter' | 'son' | 'other') =>
    state.emergencyContacts.find((c) => c.roleKey === roleKey) || state.emergencyContacts[0];

  const primaryContact = state.emergencyContacts.find((c) => c.isPrimary) || state.emergencyContacts[0];
  const digits = (p?: string) => String(p || '').replace(/[^\d+]/g, '');
  const whatsappNum = (p?: string) => {
    let d = digits(p).replace(/^\+/, '').replace(/^0+/, '');
    if (d.length === 10) d = `91${d}`;
    return d;
  };

  const landmarksList = (lang === 'hi' ? state.elderlyProfile.landmarksHi : state.elderlyProfile.landmarks)
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

  const moodLabel = () => {
    if (!state.saathiDevice.connected && state.role === 'companion') return T('Not connected', 'कनेक्शन नहीं', 'Connection nahi');
    if (recordingMode === 'audio_test') {
      return T('Audio Recording Only (No Speech-to-Text)', 'केवल ऑडियो जाँच (आवाज़ पहचान नहीं)', 'Audio Recording Only (No STT)');
    }
    if (recordingMode === 'media_recorder_stt') {
      return T('Recording Audio for STT Server…', 'STT सर्वर के लिए ऑडियो रिकॉर्ड हो रहा है…', 'Recording Audio for STT Server…');
    }
    if (state.proactive.paused || effectiveConv === 'PAUSED') return T('Conversation paused', 'बातचीत रुकी है', 'Conversation paused');
    if (effectiveConv === 'ERROR') return T('Speech-to-text unavailable', 'स्पीच-टू-टेक्स्ट उपलब्ध नहीं', 'Speech-to-text unavailable');
    if (effectiveConv === 'LISTENING') {
      return resumedTurnNotice
        ? T('Listening again…', 'फिर से सुन रही हूँ…', 'Phir se sun rahi hoon…')
        : T('Listening… Speak now', 'सुन रही हूँ… अब बोलें', 'Sun rahi hoon… ab bolein');
    }
    if (effectiveConv === 'PROCESSING') return T('Thinking…', 'सोच रही हूँ…', 'Soch rahi hoon…');
    if (effectiveConv === 'SPEAKING') return T('Smriti is speaking…', 'स्मृति बोल रही है…', 'Smriti bol rahi hai…');
    if (botState === 'reassure') return T('I am with you', 'मैं आपके साथ हूँ', 'Main aapke saath hoon');
    return T('Ready', 'तैयार', 'Ready');
  };

  return (
    <div className="space-y-4 pb-6">
      {/* Consent Prompt Card */}
      {!state.proactive.consentDecided && (
        <section className="smriti-card p-5 space-y-3">
          <h2 className="text-xl font-extrabold">{T('May Smriti help like this?', 'क्या स्मृति ऐसे मदद करे?', 'Kya Smriti aise help kare?')}</h2>
          <p className="text-base opacity-90">
            {T(
              'Speak aloud, start gentle check-ins, save chats, and show check-in results to your caregiver. You can change this in Settings.',
              'बोलकर बताना, खुद हाल पूछना, बातचीत सेव करना और नतीजे देखभाल करने वाले को दिखाना। सेटिंग्स में बदल सकते हैं।',
              'Bolna, check-ins shuru karna, chat save karna aur results caregiver ko dikhana. Settings mein badal sakte hain.'
            )}
          </p>
          <div className="grid gap-2.5">
            <button onClick={() => onSetConsent(true)} className="smriti-pill-btn w-full text-lg">
              {T('Yes, allow all', 'हाँ, सब ठीक', 'Haan, allow')}
            </button>
            <button onClick={() => onSetConsent(false)} className="smriti-pill-btn ghost w-full text-lg">
              {T('No', 'नहीं', 'Nahi')}
            </button>
            <button onClick={onDismissConsentLater} className="smriti-pill-btn ghost w-full text-sm">
              {T('Ask me later', 'बाद में पूछें', 'Baad mein')}
            </button>
          </div>
        </section>
      )}

      {/* BOT-LED STAGE */}
      <section className="text-center pt-1 pb-2 space-y-3">
        <SmritiBot
          state={botState}
          pose={effectivePose}
          onClick={() => goScene({ id: 'menu' })}
          ariaLabel="Smriti companion — tap for main menu"
        />

        <div className="flex flex-col items-center gap-1.5">
          <p className="font-extrabold text-base" role="status">
            {moodLabel()}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="inline-block text-xs font-bold tracking-wider px-3 py-0.5 rounded-full border border-[var(--soft)] bg-[var(--card)]">
              {effectiveConv.replace(/_/g, ' ')}
            </span>
            {handsFreeActive && (
              <span className="inline-flex items-center gap-1 text-xs font-extrabold px-3 py-0.5 rounded-full bg-[#2f6b32] text-white">
                🟢 {T('Hands-free conversation ON', 'हैंड्स-फ़्री बातचीत चालू है', 'Hands-free conversation ON')}
              </span>
            )}
          </div>
        </div>

        {/* Speech Bubble */}
        <div className="smriti-bubble" aria-live="polite">
          {current.bubble}
        </div>

        {/* Live Recognized Speech (Final + Interim) OR Last Recognized Utterance */}
        {(finalRecognizedText || interimText) && (
          <p className="text-sm font-bold px-4 py-2 rounded-2xl bg-[var(--peach)] border border-[var(--soft)]" aria-live="polite">
            🎙️ {T('Hearing:', 'सुना:', 'Sun rahi hoon:')}{' '}
            <span>{finalRecognizedText}</span>
            {interimText ? <span className="opacity-70"> {interimText}</span> : null}
          </p>
        )}
        {!finalRecognizedText && !interimText && heardText && (
          <p className="text-sm font-semibold opacity-80">
            {T('You said:', 'आपने कहा:', 'Aapne kaha:')} “{heardText}”
          </p>
        )}

        {/* Primary Hands-Free Conversation Button */}
        <button
          type="button"
          onClick={handleMicToggle}
          aria-pressed={handsFreeActive || recording}
          className={`w-full min-h-[62px] rounded-full border-3 font-extrabold text-xl flex items-center justify-center gap-2 transition cursor-pointer ${
            handsFreeActive || recording
              ? 'bg-[var(--danger)] border-[var(--danger)] text-white'
              : 'bg-[var(--main)] border-[var(--main)] text-[var(--onmain)]'
          }`}
        >
          {!speechRecSupported && !sttEndpointConfigured && !recording ? <MicOff className="w-5 h-5" /> : null}
          <span>
            {recordingMode === 'audio_test'
              ? `■ ${T('Stop Audio Test', 'ऑडियो जाँच रोकें', 'Stop Audio Test')} (${elapsedSeconds}s / ${MAX_RECORDING_SECONDS}s)`
              : recordingMode === 'media_recorder_stt'
                ? `■ ${T('Stop & Transcribe', 'रिकॉर्डिंग रोकें और भेजें', 'Stop & Transcribe')} (${elapsedSeconds}s / ${MAX_RECORDING_SECONDS}s)`
                : handsFreeActive || recording
                  ? `■ ${T('End Conversation', 'बातचीत बंद करें', 'Baat Band Karein')}${recording ? ` (${elapsedSeconds}s)` : ''}`
                  : `🎤 ${T('Start Conversation', 'बातचीत शुरू करें', 'Start Conversation')}`}
          </span>
        </button>

        {(handsFreeActive || recording) && (
          <p className="text-xs font-bold opacity-80" aria-live="polite">
            {recordingMode === 'audio_test'
              ? T(
                  'Audio recording only — verifying microphone hardware (does not transcribe speech)',
                  'केवल ऑडियो रिकॉर्डिंग जाँच — बोलकर कमांड नहीं चलती',
                  'Audio recording only — speech-to-text nahi karta'
                )
              : recordingMode === 'media_recorder_stt'
                ? T(
                    'Recording audio to upload to configured STT server — tap Stop & Transcribe when finished',
                    'STT सर्वर के लिए ऑडियो रिकॉर्ड हो रहा है — बोलकर Stop & Transcribe दबाएँ',
                    'STT server ke liye audio record ho raha hai'
                  )
                : effectiveConv === 'SPEAKING'
                  ? T(
                      'Smriti is speaking aloud — I will start listening automatically when finished',
                      'स्मृति बोल रही है — बात पूरी होते ही मैं फिर अपने-आप सुनूँगी',
                      'Smriti bol rahi hai — jawab ke baad apne-aap phir sunegi'
                    )
                  : T(
                      'Two-way hands-free conversation active — speak naturally, or say "Goodbye" / "Stop listening" to end',
                      'लगातार बातचीत चालू है — आराम से बोलें, या बंद करने के लिए "बंद करो" / "अलविदा" कहें',
                      'Hands-free conversation ON hai — aaram se bolein, ya "Goodbye" / "Stop listening" bolein'
                    )}
          </p>
        )}

        {/* 3-Button Control Row: Repeat Response / Stop Speaking / Pause */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => {
              const toRepeat = lastSpokenRef.current || current.bubble;
              speakBubble(toRepeat, 'speaking');
              if (!state.proactive.consent.voice) {
                setVoiceNote(
                  T(
                    'Voice read-aloud is turned off in Settings.',
                    'सेटिंग्स में बोलकर पढ़ना बंद है।',
                    'Voice read-aloud Settings mein off hai.'
                  )
                );
              }
            }}
            className="min-h-[50px] rounded-full border-2 border-[var(--soft)] bg-[var(--card)] font-bold text-sm cursor-pointer"
          >
            🔁 {T('Repeat Response', 'फिर से सुनें', 'Repeat')}
          </button>
          <button
            type="button"
            onClick={() => {
              if (effectiveConv === 'SPEAKING') {
                stopSpeaking();
                if (handsFreeRef.current && !isPausedRef.current) {
                  void startListeningSession(true);
                } else {
                  setBotState('idle');
                  setConvPhase('IDLE');
                }
                return;
              }
              setHandsFree(false);
              cleanupRecordingResources(true);
              stopSpeaking();
              setBotState('idle');
              setConvPhase('IDLE');
              setScene({ id: 'menu' });
            }}
            className="min-h-[50px] rounded-full border-2 border-[var(--soft)] bg-[var(--card)] font-bold text-sm cursor-pointer"
          >
            {effectiveConv === 'SPEAKING'
              ? `🤫 ${T('Stop Speaking', 'बोलना रोकें', 'Stop Speaking')}`
              : `⏹ ${T('Stop', 'रोकें', 'Stop')}`}
          </button>
          <button
            type="button"
            onClick={() => {
              if (!state.proactive.paused) {
                setHandsFree(false);
                cleanupRecordingResources(true);
                stopSpeaking();
                setBotState('idle');
                setConvPhase('PAUSED');
              } else {
                setConvPhase('IDLE');
              }
              onTogglePause();
            }}
            className="min-h-[50px] rounded-full border-2 border-[var(--soft)] bg-[var(--card)] font-bold text-sm cursor-pointer"
          >
            {state.proactive.paused
              ? `▶ ${T('Resume', 'फिर शुरू', 'Resume')}`
              : `⏸ ${T('Pause', 'विराम', 'Pause')}`}
          </button>
        </div>

        {/* Visible Retry Voice control when speech-to-text fails or stops */}
        {effectiveConv === 'ERROR' && !recording && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleRetryVoice}
              className="flex-1 min-h-[50px] rounded-full border-2 border-[var(--main)] bg-[var(--main)] text-[var(--onmain)] font-extrabold text-base cursor-pointer"
            >
              🔄 {T('Retry Voice', 'आवाज़ फिर से कोशिश करें', 'Retry Voice')}
            </button>
            {mediaRecSupported && !sttEndpointConfigured && (
              <button
                type="button"
                onClick={handleAudioOnlyMicTest}
                className="min-h-[50px] px-4 rounded-full border-2 border-[var(--soft)] bg-[var(--card)] font-bold text-xs cursor-pointer"
              >
                🎙️ {T('Test Mic Audio Only', 'केवल माइक ऑडियो जाँचें', 'Test Mic Audio Only')}
              </button>
            )}
          </div>
        )}

        {!state.proactive.consent.voice && (
          <div className="smriti-card p-3 flex flex-wrap items-center justify-between gap-2 text-left text-xs">
            <span className="font-bold">
              🔇 {T('Voice read-aloud is muted. Enable it so Smriti speaks aloud.', 'स्मृति की आवाज़ बंद है। बोलकर जवाब सुनने के लिए चालू करें।', 'Voice read-aloud off hai.')}
            </span>
            <button
              type="button"
              onClick={() => onSetConsent(true)}
              className="px-3 py-1.5 rounded-full bg-[var(--main)] text-[var(--onmain)] font-bold cursor-pointer"
            >
              🔊 {T('Enable Voice', 'आवाज़ चालू करें', 'Voice ON karein')}
            </button>
          </div>
        )}

        {voiceNote && (
          <div className="bg-[var(--peach)] px-4 py-3 rounded-2xl border border-[var(--soft)] text-left space-y-2" role="status">
            <p className="text-sm font-semibold">{voiceNote}</p>
            {effectiveConv !== 'ERROR' && !recording && !handsFreeActive && (
              <button
                type="button"
                onClick={handleRetryVoice}
                className="px-3.5 py-1.5 rounded-full bg-[var(--card)] border border-[var(--main)] font-bold text-xs cursor-pointer"
              >
                🔄 {T('Retry Voice', 'आवाज़ फिर शुरू करें', 'Retry Voice')}
              </button>
            )}
          </div>
        )}

        {/* Captured Audio Test Playback (clearly labeled audio-only, NOT speech transcription) */}
        {recordedAudio && (
          <div className="smriti-card p-4 text-left space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
              <span>
                🎧 {T('Audio Recording Only (No Speech-to-Text)', 'केवल ऑडियो रिकॉर्डिंग (स्पीच-टू-टेक्स्ट नहीं)', 'Audio Recording Only (No STT)')} ({recordedAudio.durationSeconds}s ·{' '}
                {Math.max(1, Math.round(recordedAudio.blob.size / 1024))} KB · {recordedAudio.mimeType})
              </span>
              <button
                type="button"
                onClick={() => setRecordedAudio(null)}
                className="underline cursor-pointer"
              >
                {T('Clear', 'हटाएँ', 'Clear')}
              </button>
            </div>
            <audio controls src={recordedAudio.url} className="w-full" />
          </div>
        )}

        {/* Collapsible Voice Runtime Diagnostics */}
        {diagnosticLogs.length > 0 && (
          <details className="smriti-card p-3 text-left text-xs">
            <summary className="font-bold cursor-pointer px-1">
              🔍 {T('Voice Diagnostics', 'वॉइस लॉग (डीबग)', 'Voice Diagnostics')} ({diagnosticLogs.length})
            </summary>
            <ul className="mt-2 space-y-1 list-none p-0 m-0 max-h-36 overflow-y-auto">
              {diagnosticLogs.map((entry) => (
                <li key={entry.id} className="opacity-85 border-b border-[var(--soft)] pb-1">
                  <strong>[{entry.time} · {entry.source}]</strong> {entry.detail}
                </li>
              ))}
            </ul>
          </details>
        )}

        {/* Interactive Scene Choices */}
        <div className="pt-2 space-y-2.5 text-left">
          {scene.id === 'menu' && (
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { icon: '📞', label: T('Call family', 'परिवार को फ़ोन', 'Family ko call'), onClick: () => goScene({ id: 'call' }, T('Whom do you want to call?', 'आप किसे फ़ोन करना चाहते हैं?', 'Aap kise call karna chahte hain?')) },
                { icon: '💊', label: T('Medicine', 'दवा', 'Dawai'), onClick: () => goScene({ id: 'medicine' }, T('Have you taken your medicine?', 'क्या आपने दवा ले ली?', 'Kya aapne dawai le li?')) },
                { icon: '🚶', label: T('Evening walk', 'शाम की सैर', 'Shaam ki sair'), onClick: () => goScene({ id: 'walk' }, T('Shall we go for the evening walk?', 'शाम की सैर पर चलें?', 'Shaam ki sair par chalein?')) },
                { icon: '🏠', label: T('Take me home', 'मुझे घर ले चलो', 'Mujhe ghar le chalo'), onClick: () => goScene({ id: 'home' }) },
                { icon: '🧩', label: T('Memory game', 'याददाश्त का खेल', 'Memory game'), onClick: () => onNavigate('games') },
                { icon: '🖼', label: T('Memory Box', 'यादों का बक्सा', 'Memory Box'), onClick: () => onNavigate('memories') },
              ].map((tile) => (
                <button
                  key={tile.label}
                  type="button"
                  onClick={tile.onClick}
                  className="smriti-card min-h-[104px] p-3 flex flex-col items-center justify-center gap-1 hover:border-[var(--main)] transition cursor-pointer"
                >
                  <span className="text-3xl" aria-hidden="true">{tile.icon}</span>
                  <strong className="text-base text-center">{tile.label}</strong>
                </button>
              ))}
              <button
                type="button"
                onClick={() => goScene({ id: 'more' })}
                className="col-span-2 smriti-card min-h-[68px] p-3 flex items-center justify-center gap-2 hover:border-[var(--main)] transition cursor-pointer"
              >
                <span className="text-2xl">💬</span>
                <strong className="text-base">{T('Try Voice Commands & Quick Questions', 'त्वरित सवाल और कमांड देखें', 'Voice Commands & Questions')}</strong>
              </button>
            </div>
          )}

          {scene.id === 'call' && (
            <div className="grid gap-2.5">
              {(['daughter', 'son', 'other'] as const).map((k) => {
                const c = contactForRole(k);
                const roleName = k === 'daughter' ? T('Daughter', 'बेटी', 'Beti') : k === 'son' ? T('Son', 'बेटा', 'Beta') : T('Other family', 'अन्य परिवार', 'Koi aur');
                return (
                  <div key={k} className="smriti-card p-3.5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-extrabold">
                        {roleName}: {c?.name}
                      </p>
                      <p className="text-xs opacity-75">{c?.phone}</p>
                    </div>
                    <div className="flex gap-2">
                      <a href={`tel:${digits(c?.phone)}`} className="smriti-pill-btn min-h-[44px] px-4 text-sm no-underline">
                        <PhoneCall className="w-4 h-4" /> {T('Call', 'कॉल', 'Call')}
                      </a>
                      <button
                        onClick={() => goScene({ id: 'callType', person: k })}
                        className="smriti-pill-btn ghost min-h-[44px] px-3 text-sm"
                      >
                        {T('More', 'अन्य', 'More')}
                      </button>
                    </div>
                  </div>
                );
              })}
              <button onClick={() => goScene({ id: 'menu' })} className="smriti-pill-btn ghost w-full">
                {T('Main menu', 'मुख्य मेनू', 'Main menu')}
              </button>
            </div>
          )}

          {scene.id === 'callType' && (
            <div className="grid gap-2.5">
              <button onClick={() => goScene({ id: 'callGo', person: scene.person, kind: 'voice' })} className="smriti-pill-btn w-full text-lg">
                📞 {T('Voice call', 'आवाज़ कॉल', 'Voice call')}
              </button>
              <button onClick={() => goScene({ id: 'callGo', person: scene.person, kind: 'video' })} className="smriti-pill-btn w-full text-lg">
                🎥 {T('Video call', 'वीडियो कॉल', 'Video call')}
              </button>
              <button onClick={() => goScene({ id: 'call' })} className="smriti-pill-btn ghost w-full">
                {T('Call someone else', 'किसी और को फ़ोन', 'Kisi aur ko call')}
              </button>
              <button onClick={() => goScene({ id: 'menu' })} className="smriti-pill-btn ghost w-full">
                {T('Main menu', 'मुख्य मेनू', 'Main menu')}
              </button>
            </div>
          )}

          {scene.id === 'callGo' && (() => {
            const c = contactForRole(scene.person);
            const num = digits(c?.phone);
            return (
              <div className="smriti-card p-5 text-center space-y-3">
                <p className="font-bold">{c?.name}</p>
                <p className="text-2xl font-extrabold">{c?.phone}</p>
                {scene.kind === 'video' ? (
                  <a
                    href={`https://wa.me/${whatsappNum(num)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="smriti-pill-btn w-full text-lg no-underline"
                  >
                    🎥 {T('Open WhatsApp', 'WhatsApp खोलें', 'WhatsApp kholein')} <ExternalLink className="w-4 h-4" />
                  </a>
                ) : (
                  <a href={`tel:${num}`} className="smriti-pill-btn w-full text-lg no-underline">
                    <PhoneCall className="w-5 h-5" /> {T('Call Now', 'फ़ोन करें', 'Call karein')}
                  </a>
                )}
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(num);
                    setCopiedMsg(T('Number copied', 'नंबर कॉपी हो गया', 'Number copy ho gaya'));
                  }}
                  className="smriti-pill-btn ghost w-full"
                >
                  <Copy className="w-4 h-4" /> {copiedMsg || T('Copy number', 'नंबर कॉपी करें', 'Number copy karein')}
                </button>
                <button onClick={() => goScene({ id: 'menu' })} className="smriti-pill-btn ghost w-full">
                  {T('Main menu', 'मुख्य मेनू', 'Main menu')}
                </button>
              </div>
            );
          })()}

          {scene.id === 'medicine' && (
            <div className="grid gap-2.5">
              {!medicineRoutine && anyMedDoneToday ? (
                <button onClick={() => goScene({ id: 'call' })} className="smriti-pill-btn w-full text-lg">
                  📞 {T('Call family', 'परिवार को फ़ोन', 'Family ko call')}
                </button>
              ) : (
                <>
                  <button
                    onClick={() => {
                      onAcknowledgeMedicine();
                      goScene({ id: 'medDone' }, T('Very good. I have noted it.', 'बहुत अच्छा। मैंने लिख लिया।', 'Bahut accha. Maine note kar liya.'));
                    }}
                    className="smriti-pill-btn w-full text-lg"
                  >
                    ✅ {T('Yes, I took it', 'हाँ, ले ली', 'Haan, le li')}
                  </button>
                  <button
                    onClick={() => {
                      onSnoozeMedicine();
                      goScene({ id: 'medLater' });
                    }}
                    className="smriti-pill-btn ghost w-full text-lg"
                  >
                    {T('Not yet', 'अभी नहीं', 'Abhi nahi')}
                  </button>
                  <button onClick={() => goScene({ id: 'medCheck' })} className="smriti-pill-btn ghost w-full text-lg">
                    {T('I am not sure', 'याद नहीं', 'Yaad nahi')}
                  </button>
                </>
              )}
              <button onClick={() => goScene({ id: 'menu' })} className="smriti-pill-btn ghost w-full">
                {T('Main menu', 'मुख्य मेनू', 'Main menu')}
              </button>
            </div>
          )}

          {(scene.id === 'medLater' || scene.id === 'medCheck' || scene.id === 'medDone' || scene.id === 'welcome' || scene.id === 'okLater' || scene.id === 'quiet') && (
            <div className="grid gap-2.5">
              {scene.id === 'medCheck' && (
                <button onClick={() => goScene({ id: 'call' })} className="smriti-pill-btn w-full text-lg">
                  📞 {T('Call family', 'परिवार को फ़ोन', 'Family ko call')}
                </button>
              )}
              <button onClick={() => goScene({ id: 'menu' })} className="smriti-pill-btn ghost w-full">
                {T('Main menu', 'मुख्य मेनू', 'Main menu')}
              </button>
            </div>
          )}

          {scene.id === 'walk' && (
            <div className="grid gap-2.5">
              <button onClick={() => goScene({ id: 'walking' })} className="smriti-pill-btn w-full text-lg">
                🚶 {T('Yes, let us go', 'हाँ, चलो', 'Haan, chalo')}
              </button>
              <button
                onClick={() => {
                  onSnoozeWalk();
                  goScene({ id: 'okLater' });
                }}
                className="smriti-pill-btn ghost w-full"
              >
                {T('Remind me later', 'बाद में याद दिलाना', 'Baad mein yaad dilana')}
              </button>
              <button onClick={() => goScene({ id: 'menu' })} className="smriti-pill-btn ghost w-full">
                {T('Main menu', 'मुख्य मेनू', 'Main menu')}
              </button>
            </div>
          )}

          {scene.id === 'walking' && (
            <div className="grid gap-2.5">
              <button
                onClick={() => {
                  onAcknowledgeWalk();
                  goScene({ id: 'welcome' });
                }}
                className="smriti-pill-btn w-full text-lg"
              >
                🏠 {T('I am back home', 'मैं घर आ गया / गई', 'Main ghar aa gaya / gayi')}
              </button>
              <button onClick={() => goScene({ id: 'home' })} className="smriti-pill-btn w-full text-lg">
                {T('I forgot the way', 'रास्ता भूल गया / गई', 'Raasta bhool gaya / gayi')}
              </button>
              <button onClick={() => goScene({ id: 'call' })} className="smriti-pill-btn ghost w-full">
                📞 {T('Call family', 'परिवार को फ़ोन', 'Family ko call')}
              </button>
            </div>
          )}

          {scene.id === 'home' && (
            <div className="space-y-3">
              <div className="smriti-card border-4 border-[var(--accent)] p-5 space-y-2">
                <h3 className="text-xl font-extrabold flex items-center gap-2">
                  <span>🏠</span> {T('My home is here', 'मेरा घर यहाँ है', 'Mera ghar yahan hai')}
                </h3>
                <p className="text-lg font-bold">
                  {lang === 'hi' ? state.elderlyProfile.homeAddressHi : state.elderlyProfile.homeAddress}
                </p>
                {landmarksList.length > 0 && (
                  <ol className="smriti-path text-base">
                    {landmarksList.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ol>
                )}
                <p className="text-sm font-bold pt-1">
                  📞 {primaryContact?.name} · {primaryContact?.phone}
                </p>
              </div>

              <a
                href={`https://www.google.com/maps/dir/?api=1&travelmode=walking&destination=${encodeURIComponent(
                  state.elderlyProfile.homeAddress
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="smriti-pill-btn w-full text-lg no-underline"
              >
                <MapPin className="w-5 h-5" /> {T('Open walking directions', 'पैदल रास्ता खोलें', 'Paidal raasta kholein')}
              </a>
              <p className="text-xs font-semibold opacity-80 px-2">
                {T(
                  'Opens Google Maps. Turn on location there. Smriti cannot see where you are.',
                  'Google Maps खुलेगा। वहाँ लोकेशन चालू करें। स्मृति आपकी जगह नहीं देख सकती।',
                  'Google Maps khulega. Wahan location on karein. Smriti aapki jagah nahi dekh sakti.'
                )}
              </p>

              {landmarksList.length > 0 && (
                <button onClick={() => speakBubble(landmarksList.join('. '), 'speaking')} className="smriti-pill-btn ghost w-full">
                  <Volume2 className="w-5 h-5" /> {T('Read the way to me', 'रास्ता पढ़कर सुनाएँ', 'Raasta padhkar sunayein')}
                </button>
              )}
              <button onClick={() => goScene({ id: 'call' })} className="smriti-pill-btn w-full">
                📞 {T('Call family', 'परिवार को फ़ोन', 'Family ko call')}
              </button>
              <button onClick={() => goScene({ id: 'menu' })} className="smriti-pill-btn ghost w-full">
                {T('Main menu', 'मुख्य मेनू', 'Main menu')}
              </button>
            </div>
          )}

          {scene.id === 'more' && (
            <div className="grid gap-2">
              {[
                T('Hello', 'नमस्ते', 'Hello'),
                T("What is today's date?", 'आज की तारीख क्या है?', "What is today's date?"),
                T('Remind me to take medicine', 'दवाई लेना याद दिलाओ', 'Remind me to take medicine'),
                T('Show my medicines', 'मेरी दवाइयाँ दिखाओ', 'Show my medicines'),
                T('Call my family', 'परिवार को फ़ोन लगाओ', 'Call my family'),
                T('Tell me a joke', 'एक चुटकुला सुनाओ', 'Tell me a joke'),
                T('Repeat your response', 'फिर से बोलिए', 'Repeat your response'),
              ].map((q) => (
                <button key={q} onClick={() => handleVoiceQuery(q)} className="smriti-pill-btn ghost w-full justify-start text-left">
                  {q}
                </button>
              ))}
              <button onClick={() => goScene({ id: 'menu' })} className="smriti-pill-btn ghost w-full">
                {T('Main menu', 'मुख्य मेनू', 'Main menu')}
              </button>
            </div>
          )}

          {scene.id === 'answer' && (
            <div className="grid gap-2">
              {scene.result.actions.map((act) => {
                if (act === 'call' || act.startsWith('call:')) {
                  const role = act.split(':')[1] as 'daughter' | 'son' | 'other' | undefined;
                  return (
                    <button
                      key={act}
                      onClick={() => goScene(role ? { id: 'callType', person: role } : { id: 'call' })}
                      className="smriti-pill-btn w-full"
                    >
                      📞 {T('Call family', 'परिवार को फ़ोन', 'Family ko call')}
                    </button>
                  );
                }
                if (act === 'medicine') {
                  return (
                    <button key={act} onClick={() => goScene({ id: 'medicine' })} className="smriti-pill-btn w-full">
                      💊 {T('Confirm Medicine', 'दवाई की पुष्टि करें', 'Medicine Confirm')}
                    </button>
                  );
                }
                if (act === 'routine') {
                  return (
                    <button key={act} onClick={() => onNavigate('routine')} className="smriti-pill-btn w-full">
                      ⏰ {T('Open My Day & Medicines', 'मेरा दिन और दवाइयाँ खोलें', 'Open My Day')}
                    </button>
                  );
                }
                if (act === 'photos') {
                  return (
                    <button key={act} onClick={() => onNavigate('memories')} className="smriti-pill-btn w-full">
                      🖼 {T('Open my memories', 'मेरी यादें खोलें', 'Meri yaadein kholein')}
                    </button>
                  );
                }
                if (act === 'game') {
                  return (
                    <button key={act} onClick={() => onNavigate('games')} className="smriti-pill-btn w-full">
                      🧩 {T('Memory game', 'याददाश्त का खेल', 'Memory game')}
                    </button>
                  );
                }
                if (act === 'home') {
                  return (
                    <button key={act} onClick={() => goScene({ id: 'home' })} className="smriti-pill-btn w-full">
                      🏠 {T('Take me home', 'घर का रास्ता', 'Ghar ka raasta')}
                    </button>
                  );
                }
                if (act === 'sos112') {
                  return (
                    <a key={act} href="tel:112" className="smriti-pill-btn help w-full no-underline">
                      📞 Call 112
                    </a>
                  );
                }
                if (act === 'helpline') {
                  return (
                    <a key={act} href="tel:14416" className="smriti-pill-btn w-full no-underline">
                      📞 Tele-MANAS 14416
                    </a>
                  );
                }
                if (act === 'notNow') {
                  return (
                    <button key={act} onClick={() => goScene({ id: 'quiet' })} className="smriti-pill-btn ghost w-full">
                      {T('Not now', 'अभी नहीं', 'Abhi nahi')}
                    </button>
                  );
                }
                return null;
              })}
              <button onClick={() => goScene({ id: 'menu' })} className="smriti-pill-btn ghost w-full">
                {T('Main menu', 'मुख्य मेनू', 'Main menu')}
              </button>
            </div>
          )}
        </div>

        {/* Text Fallback ("Type instead") */}
        <details open={typeOpen} onToggle={(e) => setTypeOpen((e.target as HTMLDetailsElement).open)} className="smriti-card p-3.5 text-left">
          <summary className="font-bold cursor-pointer list-none flex items-center justify-between px-2">
            <span>⌨️ {T('Type instead', 'लिखकर बताएँ', 'Type karke batayein')}</span>
            <span className="text-xs opacity-70">{T('Always works without mic', 'बिना माइक के भी काम करता है', 'Text fallback')}</span>
          </summary>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleVoiceQuery(typedInput);
              setTypedInput('');
            }}
            className="flex flex-wrap gap-2 mt-3"
          >
            <input
              value={typedInput}
              onChange={(e) => setTypedInput(e.target.value)}
              placeholder={T('Type: Hello, Show my medicines, Tell me a joke…', 'लिखें: नमस्ते, दवा दिखाओ, चुटकुला सुनाओ…', 'Type: Hello, medicines, joke…')}
              className="flex-1 min-w-[180px] min-h-[50px] px-4 rounded-full border-2 border-[var(--main)] bg-[var(--bg)] text-[var(--ink)]"
            />
            <button type="submit" className="smriti-pill-btn">
              {T('Send', 'भेजें', 'Bhejein')}
            </button>
          </form>
        </details>
      </section>

      {/* Big Red SOS Help Button + Direct Telephone Links */}
      <div className="space-y-2">
        <button onClick={onOpenSos} className="smriti-pill-btn help w-full text-2xl min-h-[64px]">
          🆘 {T('Need Help', 'मदद चाहिए', 'Madad Chahiye')}
        </button>
        {primaryContact && (
          <div className="grid grid-cols-2 gap-2">
            <a href={`tel:${digits(primaryContact.phone)}`} className="smriti-pill-btn ghost w-full text-sm no-underline">
              <PhoneCall className="w-4 h-4 text-[var(--main)]" /> {T('Call', 'कॉल:', 'Call')} {primaryContact.name.split(' ')[0]}
            </a>
            <a href="tel:112" className="smriti-pill-btn ghost w-full text-sm no-underline">
              <PhoneCall className="w-4 h-4 text-[var(--danger)]" /> {T('Emergency 112', 'आपातकाल 112', 'Emergency 112')}
            </a>
          </div>
        )}
      </div>

      {/* Active Help Status Box */}
      {state.activeHelp && (state.activeHelp.status === 'open' || state.activeHelp.status === 'acknowledged') && (
        <div className="smriti-card border-4 border-[var(--danger)] p-5 space-y-2 text-center" role="status">
          <p className="font-extrabold text-lg">
            {state.activeHelp.status === 'open'
              ? T('Help alert sent. Waiting for your caregiver to see it.', 'मदद का संदेश भेजा गया। देखभाल करने वाले का इंतज़ार है।', 'Help alert bhej diya. Caregiver ka wait hai.')
              : T('Your caregiver has seen it and is responding.', 'देखभाल करने वाले ने देख लिया है और मदद कर रहे हैं।', 'Caregiver ne dekh liya hai, madad aa rahi hai.')}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <a href="tel:112" className="smriti-pill-btn help no-underline">
              📞 {T('Urgent? Call 112', 'बहुत ज़रूरी? 112', 'Call 112')}
            </a>
            <button onClick={onCancelHelp} className="smriti-pill-btn ghost">
              {T('Cancel', 'रद्द करें', 'Cancel')}
            </button>
          </div>
        </div>
      )}

      {/* My Memory Box Featured Card */}
      <section className="smriti-card p-5 text-center space-y-2">
        <div className="pointer-events-none flex justify-center">
          <SmritiBot state="idle" pose="photos" mini />
        </div>
        <h2 className="text-2xl font-extrabold">{T('My Memory Box', 'मेरा यादों का बक्सा', 'Mera Memory Box')}</h2>
        <p className="text-base opacity-85">
          {T('Your favourite people, places, and moments.', 'आपके प्यारे लोग, जगहें और पल।', 'Aapke favourite log, jagah aur pal.')}
        </p>
        <button onClick={() => onNavigate('memories')} className="smriti-pill-btn w-full text-lg">
          {T('Open my memories', 'मेरी यादें खोलें', 'Meri yaadein kholein')}
        </button>
      </section>

      {/* Familiar People Quick Cards */}
      <section className="smriti-card p-5 space-y-3">
        <h2 className="text-xl font-extrabold">{T('People Who Love You', 'आपके अपने लोग', 'Aapke Apne Log')}</h2>
        <div className="grid grid-cols-2 gap-2.5">
          {state.familiarPeople.map((person) => (
            <button
              key={person.id}
              onClick={() => speakBubble(lang === 'hi' ? person.voiceGreetingHi : person.voiceGreeting, 'speaking')}
              className="p-3 rounded-2xl border-2 border-[var(--soft)] bg-[var(--bg)] text-left flex items-center gap-2.5 hover:border-[var(--main)] transition cursor-pointer"
            >
              <PersonAvatar type={person.avatarType} photoUrl={person.photoUrl} name={person.name} className="w-12 h-12" />
              <div className="min-w-0">
                <p className="font-bold text-sm truncate">{person.name}</p>
                <p className="text-xs opacity-75 truncate">{lang === 'hi' ? person.relationshipHi : person.relationship}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* My Companion Connection Card */}
      <section className="smriti-card p-5 text-center space-y-2.5">
        <h2 className="text-xl font-extrabold">{T('My Companion', 'मेरा साथी', 'Mera Saathi')}</h2>
        <div className="flex items-center justify-center gap-2 flex-wrap">
          <span className="font-bold">Smriti Companion</span>
          <span
            className={`px-3 py-0.5 rounded-full text-xs font-extrabold border ${
              state.saathiDevice.connected ? 'bg-[#2f6b32] border-[#2f6b32] text-white' : 'border-current opacity-80'
            }`}
          >
            {state.saathiDevice.connected ? `✓ ${T('Connected', 'जुड़ा हुआ', 'Connected')}` : `✕ ${T('Disconnected', 'जुड़ा नहीं है', 'Disconnected')}`}
          </span>
        </div>
        <button onClick={() => onNavigate('connect')} className="smriti-pill-btn w-full text-lg">
          <Bluetooth className="w-5 h-5" /> {T('Connect My Bot', 'मेरा बॉट जोड़ें', 'Mera Bot Jodein')}
        </button>
      </section>

      {/* Today's Quick Routine Summary */}
      <section className="smriti-card p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-extrabold">{T('Today’s Plan', 'आज की दिनचर्या', 'Aaj ka Plan')}</h2>
          <button onClick={() => onNavigate('routine')} className="text-sm font-bold underline">
            {T('See all', 'सभी देखें', 'Sab dekhein')}
          </button>
        </div>
        <div className="space-y-2">
          {state.routines.slice(0, 4).map((r) => (
            <div key={r.id} className="p-3 rounded-2xl border-2 border-[var(--soft)] flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className={`font-bold text-sm truncate ${r.status === 'completed' ? 'line-through opacity-70' : ''}`}>
                  {lang === 'hi' ? r.titleHi : r.title}
                </p>
                <p className="text-xs opacity-75">{r.time}</p>
              </div>
              {r.status === 'completed' ? (
                <CheckCircle2 className="w-5 h-5 text-[var(--main)] shrink-0" />
              ) : (
                <button
                  onClick={() => onNavigate('routine')}
                  className="px-3 py-1 rounded-full border border-[var(--main)] text-xs font-bold shrink-0"
                >
                  {T('Open', 'खोलें', 'Open')}
                </button>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
