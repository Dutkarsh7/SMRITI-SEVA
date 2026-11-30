import React, { useEffect, useState } from 'react';
import { SlidersHorizontal, UserCheck, Smartphone, SunMoon } from 'lucide-react';
import { initialDemoState } from './data/demoData';
import { AppState, GameId, Language, PersonalFacts, ProactiveSettings, RoutineItem, UserRole } from './types';
import { OnboardingFlow } from './components/OnboardingFlow';
import { BotStageHome, MainNavTab } from './components/BotStageHome';
import { GamesSection } from './components/GamesSection';
import { MemoriesSection } from './components/MemoriesSection';
import { RoutinesSection } from './components/RoutinesSection';
import { ConnectAndSaathiView, CompanionDeviceView } from './components/ConnectAndCompanion';
import { CompanionStatesGallery, DemoScenariosView } from './components/ShowcaseViews';
import { ChatsHistoryView, SettingsView } from './components/ChatsAndSettingsViews';
import { CaregiverDashboard } from './components/CaregiverDashboard';
import { AccessibilityDrawer } from './components/AccessibilityDrawer';
import { SosModal } from './components/SosModal';
import { ReminderNotificationModal } from './components/ReminderNotificationModal';
import { ParsedNewReminder } from './utils/smritiBrain';
import { t, tr } from './i18n/translations';

const STORAGE_KEY = 'smriti_sahyog_state_v2';

function loadSavedState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialDemoState;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    return {
      ...initialDemoState,
      ...parsed,
      elderlyProfile: { ...initialDemoState.elderlyProfile, ...parsed.elderlyProfile },
      personalFacts: { ...initialDemoState.personalFacts, ...parsed.personalFacts },
      proactive: { ...initialDemoState.proactive, ...parsed.proactive },
      caregiverSettings: { ...initialDemoState.caregiverSettings, ...parsed.caregiverSettings },
      accessibility: { ...initialDemoState.accessibility, ...parsed.accessibility },
      saathiDevice: { ...initialDemoState.saathiDevice, ...parsed.saathiDevice },
      liveMessages: parsed.liveMessages || initialDemoState.liveMessages,
    };
  } catch {
    return initialDemoState;
  }
}

export function App() {
  const [state, setState] = useState<AppState>(loadSavedState);
  const [activeTab, setActiveTab] = useState<MainNavTab>('home');
  const [accessibilityOpen, setAccessibilityOpen] = useState(false);
  const [sosOpen, setSosOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    const html = document.documentElement;
    html.lang = state.language === 'hi' ? 'hi' : state.language === 'hg' ? 'hi-Latn' : 'en';
    html.dataset.theme = state.accessibility.theme;
    html.classList.remove('text-scale-normal', 'text-scale-large', 'text-scale-xlarge');
    html.classList.add(`text-scale-${state.accessibility.textScale}`);
    html.classList.toggle('high-contrast', state.accessibility.highContrast);
    html.classList.toggle('reduced-motion', state.accessibility.reducedMotion);
  }, [state.accessibility, state.language]);

  // Local reminder clock watcher (checks every 30 seconds for matching HH:MM upcoming routines)
  useEffect(() => {
    const checkDueReminders = () => {
      const now = new Date();
      const nowHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      setState((prev) => {
        if (prev.activeReminderModalId) return prev;
        const matching = prev.routines.find((r) => r.status === 'upcoming' && r.time24 === nowHHMM);
        if (!matching) return prev;
        return {
          ...prev,
          routines: prev.routines.map((r) => (r.id === matching.id ? { ...r, status: 'due' } : r)),
          activeReminderModalId: matching.id,
        };
      });
    };
    const timer = window.setInterval(checkDueReminders, 30000);
    return () => window.clearInterval(timer);
  }, []);

  const hi = state.language === 'hi';

  const handleAcknowledgeRoutine = (id: string, by: 'elderly' | 'caregiver' = 'elderly') => {
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setState((prev) => {
      const target = prev.routines.find((r) => r.id === id);
      const updatedRoutines = prev.routines.map((r) =>
        r.id === id ? { ...r, status: 'completed' as const, completedAt: nowTime, confirmedBy: by } : r
      );
      const shouldAddAlert = target && prev.caregiverSettings.notifyOnMedicationConfirm;
      const newAlerts = shouldAddAlert
        ? [
            {
              id: `a-${Date.now()}`,
              type: 'routine_completed' as const,
              title: `Confirmed: ${target.title}`,
              titleHi: `पुष्टि हुई: ${target.titleHi}`,
              detail: `Marked complete at ${nowTime} (${by}).`,
              detailHi: `${nowTime} पर पूर्ण हुआ (${by})।`,
              timestamp: nowTime,
              read: false,
            },
            ...prev.alerts,
          ]
        : prev.alerts;

      const updatedHistory = prev.engagementHistory.map((d, idx) =>
        idx === prev.engagementHistory.length - 1
          ? { ...d, routinesCompleted: Math.min(d.routinesTotal, d.routinesCompleted + 1) }
          : d
      );

      return {
        ...prev,
        routines: updatedRoutines,
        alerts: newAlerts,
        engagementHistory: updatedHistory,
        activeReminderModalId: prev.activeReminderModalId === id ? null : prev.activeReminderModalId,
      };
    });
  };

  const handleSnoozeRoutine = (id: string) => {
    setState((prev) => ({
      ...prev,
      routines: prev.routines.map((r) => (r.id === id ? { ...r, status: 'snoozed' } : r)),
      activeReminderModalId: null,
    }));
  };

  const handleMarkMissed = (id: string) => {
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setState((prev) => {
      const target = prev.routines.find((r) => r.id === id);
      const newAlert =
        target && prev.caregiverSettings.notifyOnMissedRoutine
          ? [
              {
                id: `a-${Date.now()}`,
                type: 'routine_missed' as const,
                title: `Missed Reminder: ${target.title}`,
                titleHi: `छूटा हुआ रिमाइंडर: ${target.titleHi}`,
                detail: `${prev.elderlyProfile.preferredName} has not confirmed ${target.time} reminder yet.`,
                detailHi: `${prev.elderlyProfile.preferredNameHi} ने ${target.time} के रिमाइंडर की पुष्टि अभी नहीं की है।`,
                timestamp: nowTime,
                read: false,
              },
              ...prev.alerts,
            ]
          : prev.alerts;
      return {
        ...prev,
        routines: prev.routines.map((r) => (r.id === id ? { ...r, status: 'missed' } : r)),
        alerts: newAlert,
      };
    });
  };

  const handleCreateReminderFromVoice = (parsed: ParsedNewReminder) => {
    const newItem: RoutineItem = {
      id: `r-voice-${Date.now()}`,
      title: parsed.title,
      titleHi: parsed.titleHi,
      category: parsed.category,
      time: parsed.time,
      time24: parsed.time24,
      instructions: parsed.instructions,
      instructionsHi: parsed.instructionsHi,
      status: 'upcoming',
      notifyCaregiverOnMiss: parsed.category === 'medication',
    };
    setState((prev) => ({
      ...prev,
      routines: [newItem, ...prev.routines],
    }));
  };

  const handleCompleteGame = (gameId: GameId, hintsUsed: number) => {
    setState((prev) => {
      const cur = prev.gameProgress[gameId];
      const nextStreak = hintsUsed === 0 ? cur.recentSuccessStreak + 1 : 0;
      const nextLevel = nextStreak >= 2 && cur.level < 5 ? cur.level + 1 : cur.level;
      return {
        ...prev,
        gameProgress: {
          ...prev.gameProgress,
          [gameId]: {
            ...cur,
            sessionsPlayed: cur.sessionsPlayed + 1,
            hintsUsedTotal: cur.hintsUsedTotal + hintsUsed,
            lastPlayed: 'Just now',
            recentSuccessStreak: nextStreak >= 2 ? 0 : nextStreak,
            level: nextLevel,
          },
        },
        engagementHistory: prev.engagementHistory.map((d, idx) =>
          idx === prev.engagementHistory.length - 1
            ? { ...d, gameSessions: d.gameSessions + 1, hintsUsed: d.hintsUsed + hintsUsed }
            : d
        ),
      };
    });
  };

  const handleLogSos = (contactName: string) => {
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setState((prev) => ({
      ...prev,
      activeHelp: {
        id: `h-${Date.now()}`,
        status: 'open',
        source: prev.role,
        contactName,
        createdAt: nowTime,
      },
      alerts: [
        {
          id: `a-${Date.now()}`,
          type: 'sos_triggered',
          title: 'SOS Help Triggered',
          titleHi: 'आपातकालीन SOS सहायता सक्रिय',
          detail: `Help alert initiated for ${contactName}.`,
          detailHi: `${contactName} के लिए सहायता अलर्ट शुरू किया गया।`,
          timestamp: nowTime,
          read: false,
        },
        ...prev.alerts,
      ],
    }));
  };

  const handleLogOutdoorHelp = () => {
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setState((prev) => ({
      ...prev,
      alerts: [
        {
          id: `a-${Date.now()}`,
          type: 'outdoor_help',
          title: 'Portable Companion Outdoor Guidance Activated',
          titleHi: 'पोर्टेबल साथी बाहर सहायता सक्रिय',
          detail: 'Calm reassurance and verified home card displayed on portable ID-card companion.',
          detailHi: 'पोर्टेबल ID साथी पर शांत मार्गदर्शन और घर का पता दिखाया गया।',
          timestamp: nowTime,
          read: false,
        },
        ...prev.alerts,
      ],
    }));
  };

  const handleLogChat = (userText: string, smritiText: string) => {
    setState((prev) => {
      if (!prev.proactive.consent.history) return prev;
      return {
        ...prev,
        liveMessages: [
          ...prev.liveMessages,
          { id: `u-${Date.now()}`, from: 'user' as const, text: userText },
          { id: `s-${Date.now() + 1}`, from: 'smriti' as const, text: smritiText },
        ].slice(-40),
        engagementHistory: prev.engagementHistory.map((d, idx) =>
          idx === prev.engagementHistory.length - 1 ? { ...d, voiceChats: d.voiceChats + 1 } : d
        ),
      };
    });
  };

  const handleSaveFacts = (facts: PersonalFacts, changedKeys: (keyof PersonalFacts)[], sourceLabel: string) => {
    setState((prev) => {
      const nextMeta = { ...prev.factMeta };
      const now = Date.now();
      for (const k of changedKeys) {
        if (facts[k].trim()) {
          nextMeta[k] = { by: sourceLabel, at: now };
        } else {
          delete nextMeta[k];
        }
      }
      return {
        ...prev,
        personalFacts: facts,
        factMeta: nextMeta,
      };
    });
  };

  const handleSaveProactive = (patch: Partial<ProactiveSettings>) => {
    setState((prev) => ({
      ...prev,
      proactive: { ...prev.proactive, ...patch },
    }));
  };

  const toggleTheme = () => {
    setState((prev) => ({
      ...prev,
      accessibility: {
        ...prev.accessibility,
        theme: prev.accessibility.theme === 'dark' ? 'light' : 'dark',
      },
    }));
  };

  const activeReminder = state.routines.find((r) => r.id === state.activeReminderModalId) || null;

  if (!state.hasCompletedOnboarding) {
    return (
      <OnboardingFlow
        state={state}
        onUpdateState={setState}
        onComplete={(role: UserRole) => {
          setState((prev) => ({ ...prev, hasCompletedOnboarding: true, role }));
          setActiveTab('home');
        }}
      />
    );
  }

  return (
    <>
      {state.role === 'caregiver' ? (
        <CaregiverDashboard
          state={state}
          onSwitchToElderly={() => setState((prev) => ({ ...prev, role: 'elderly' }))}
          onAddRoutine={(item) => setState((prev) => ({ ...prev, routines: [...prev.routines, item] }))}
          onDeleteRoutine={(id) => setState((prev) => ({ ...prev, routines: prev.routines.filter((r) => r.id !== id) }))}
          onCaregiverCompleteRoutine={(id) => handleAcknowledgeRoutine(id, 'caregiver')}
          onAddMemory={(item) => setState((prev) => ({ ...prev, memories: [item, ...prev.memories] }))}
          onDeleteMemory={(id) => setState((prev) => ({ ...prev, memories: prev.memories.filter((m) => m.id !== id) }))}
          onSavePersonalFacts={(facts, changed) => handleSaveFacts(facts, changed, 'Entered on caregiver screen')}
          onSaveProactive={handleSaveProactive}
          onUpdateProfile={(patch) => setState((prev) => ({ ...prev, elderlyProfile: { ...prev.elderlyProfile, ...patch } }))}
          onUpdateCaregiverSettings={(patch) =>
            setState((prev) => ({ ...prev, caregiverSettings: { ...prev.caregiverSettings, ...patch } }))
          }
          onAddContact={(c) => setState((prev) => ({ ...prev, emergencyContacts: [...prev.emergencyContacts, c] }))}
          onDeleteContact={(id) =>
            setState((prev) => ({ ...prev, emergencyContacts: prev.emergencyContacts.filter((c) => c.id !== id) }))
          }
          onUpdateDevice={(patch) => setState((prev) => ({ ...prev, saathiDevice: { ...prev.saathiDevice, ...patch } }))}
          onMarkAlertsRead={() =>
            setState((prev) => ({ ...prev, alerts: prev.alerts.map((a) => ({ ...a, read: true })) }))
          }
          onUpdateHelpStatus={(status) =>
            setState((prev) => ({
              ...prev,
              activeHelp: prev.activeHelp ? { ...prev.activeHelp, status } : null,
            }))
          }
          onOpenSos={() => setSosOpen(true)}
          onLogOutdoorHelp={handleLogOutdoorHelp}
        />
      ) : state.role === 'companion' ? (
        <div className="min-h-screen bg-[var(--bg)]">
          <header className="smriti-header-blob">
            <h1 className="text-3xl font-extrabold m-0">Smriti Companion</h1>
            <p className="text-sm opacity-90 m-0">
              {tr(state.language, 'Second-device companion screen', 'दूसरा साथी डिवाइस', 'Second-device companion')}
            </p>
          </header>
          <CompanionDeviceView
            state={state}
            onExitToMain={() => setState((prev) => ({ ...prev, role: 'elderly' }))}
            onPairWithCode={() =>
              setState((prev) => ({
                ...prev,
                saathiDevice: { ...prev.saathiDevice, paired: true, connected: true, pairingCode: null },
              }))
            }
            onDisconnectDevice={() =>
              setState((prev) => ({
                ...prev,
                saathiDevice: { ...prev.saathiDevice, connected: false },
              }))
            }
            onAcknowledgeRoutine={(id) => handleAcknowledgeRoutine(id, 'elderly')}
            onOpenSos={() => setSosOpen(true)}
            onOpenMemories={() => {
              setState((prev) => ({ ...prev, role: 'elderly' }));
              setActiveTab('memories');
            }}
            onChangeLanguage={(l) => setState((prev) => ({ ...prev, language: l }))}
            onToggleTheme={toggleTheme}
          />
        </div>
      ) : (
        <div className="min-h-screen bg-[var(--bg)] pb-28">
          <header className="smriti-header-blob">
            <h1 className="text-3xl sm:text-4xl font-extrabold m-0">Smriti Sahyog</h1>
            <p className="text-base opacity-95 m-0">
              {tr(state.language, 'Namaste', 'नमस्ते', 'Namaste')} · {t(state.language, 'tagline')}
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <button
                onClick={() => setState((prev) => ({ ...prev, role: 'caregiver' }))}
                className="px-3.5 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <UserCheck className="w-3.5 h-3.5" /> {t(state.language, 'switchToCaregiver')}
              </button>
              <button
                onClick={() => setState((prev) => ({ ...prev, role: 'companion' }))}
                className="px-3.5 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Smartphone className="w-3.5 h-3.5" /> {t(state.language, 'companionMode')}
              </button>
              <button
                onClick={toggleTheme}
                className="px-3.5 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <SunMoon className="w-3.5 h-3.5" /> {state.accessibility.theme === 'dark' ? 'Light' : 'Dark'}
              </button>
              <button
                onClick={() => setAccessibilityOpen(true)}
                className="px-3.5 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" /> {t(state.language, 'accessibility')}
              </button>
            </div>
          </header>

          <main className="max-w-[600px] mx-auto px-3.5 pt-3">
            {activeTab === 'home' && (
              <BotStageHome
                state={state}
                onNavigate={setActiveTab}
                onSetConsent={(allowAll) =>
                  handleSaveProactive({
                    consentDecided: true,
                    consent: {
                      voice: allowAll,
                      proactive: allowAll,
                      history: allowAll,
                      notify: allowAll,
                    },
                  })
                }
                onDismissConsentLater={() => handleSaveProactive({ consentDecided: true })}
                onTogglePause={() => handleSaveProactive({ paused: !state.proactive.paused })}
                onAcknowledgeMedicine={() => {
                  const med = state.routines.find((r) => r.category === 'medication' && r.status !== 'completed');
                  if (med) handleAcknowledgeRoutine(med.id, 'elderly');
                }}
                onSnoozeMedicine={() => {
                  const med = state.routines.find((r) => r.category === 'medication' && r.status !== 'completed');
                  if (med) handleSnoozeRoutine(med.id);
                }}
                onAcknowledgeWalk={() => {
                  const walk = state.routines.find((r) => r.category === 'exercise' && r.status !== 'completed');
                  if (walk) handleAcknowledgeRoutine(walk.id, 'elderly');
                }}
                onSnoozeWalk={() => {
                  const walk = state.routines.find((r) => r.category === 'exercise' && r.status !== 'completed');
                  if (walk) handleSnoozeRoutine(walk.id);
                }}
                onCreateReminderFromVoice={handleCreateReminderFromVoice}
                onOpenSos={() => setSosOpen(true)}
                onCancelHelp={() =>
                  setState((prev) => ({
                    ...prev,
                    activeHelp: prev.activeHelp ? { ...prev.activeHelp, status: 'cancelled' } : null,
                  }))
                }
                onLogChat={handleLogChat}
              />
            )}

            {activeTab === 'routine' && (
              <RoutinesSection
                state={state}
                onAcknowledge={(id) => handleAcknowledgeRoutine(id, 'elderly')}
                onSnooze={handleSnoozeRoutine}
                onMarkMissed={handleMarkMissed}
                onTriggerReminderModal={(id) => setState((prev) => ({ ...prev, activeReminderModalId: id }))}
                onAddRoutine={(item) => setState((prev) => ({ ...prev, routines: [item, ...prev.routines] }))}
                onDeleteRoutine={(id) => setState((prev) => ({ ...prev, routines: prev.routines.filter((r) => r.id !== id) }))}
              />
            )}

            {activeTab === 'games' && (
              <GamesSection
                state={state}
                onCompleteGame={handleCompleteGame}
                onReturnHome={() => setActiveTab('home')}
              />
            )}

            {activeTab === 'memories' && (
              <MemoriesSection
                state={state}
                onViewMemory={() =>
                  setState((prev) => ({
                    ...prev,
                    engagementHistory: prev.engagementHistory.map((d, idx) =>
                      idx === prev.engagementHistory.length - 1 ? { ...d, memoriesViewed: d.memoriesViewed + 1 } : d
                    ),
                  }))
                }
                onToggleFav={(id) =>
                  setState((prev) => ({
                    ...prev,
                    memories: prev.memories.map((m) => (m.id === id ? { ...m, fav: !m.fav } : m)),
                  }))
                }
                onSaveUserStory={(id, story) =>
                  setState((prev) => ({
                    ...prev,
                    memories: prev.memories.map((m) => (m.id === id ? { ...m, userStoryNote: story } : m)),
                  }))
                }
                onCallFamily={() => setSosOpen(true)}
              />
            )}

            {activeTab === 'chats' && (
              <ChatsHistoryView
                state={state}
                currentMessages={state.liveMessages}
                onStartNewChat={() => {
                  if (state.liveMessages.length) {
                    const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                    setState((prev) => ({
                      ...prev,
                      chatHistory: [
                        { id: `ch-${Date.now()}`, at: `Today, ${nowStr}`, messages: prev.liveMessages },
                        ...prev.chatHistory,
                      ].slice(0, 8),
                      liveMessages: [],
                    }));
                  }
                }}
                onGoHomeToTalk={() => setActiveTab('home')}
              />
            )}

            {activeTab === 'connect' && (
              <ConnectAndSaathiView
                state={state}
                onBack={() => setActiveTab('home')}
                onUpdateDevice={(patch) =>
                  setState((prev) => ({ ...prev, saathiDevice: { ...prev.saathiDevice, ...patch } }))
                }
                onSwitchToCompanionMode={() => setState((prev) => ({ ...prev, role: 'companion' }))}
                onOpenSos={() => setSosOpen(true)}
                onLogOutdoorHelp={handleLogOutdoorHelp}
              />
            )}

            {activeTab === 'settings' && (
              <SettingsView
                state={state}
                onChangeLanguage={(lang) => setState((prev) => ({ ...prev, language: lang }))}
                onToggleTheme={toggleTheme}
                onOpenAccessibility={() => setAccessibilityOpen(true)}
                onOpenCaregiver={() => setState((prev) => ({ ...prev, role: 'caregiver' }))}
                onOpenConnect={() => setActiveTab('connect')}
                onOpenCompanionMode={() => setState((prev) => ({ ...prev, role: 'companion' }))}
                onOpenMascotGallery={() => setActiveTab('mascot')}
                onOpenDemoScenarios={() => setActiveTab('demo')}
                onSavePersonalFacts={(facts, changed) => handleSaveFacts(facts, changed, 'Entered on main app')}
                onSaveProactive={handleSaveProactive}
                onRestartOnboarding={() => {
                  setState((prev) => ({ ...prev, hasCompletedOnboarding: false }));
                }}
              />
            )}

            {activeTab === 'mascot' && (
              <CompanionStatesGallery language={state.language} onBack={() => setActiveTab('settings')} />
            )}

            {activeTab === 'demo' && (
              <DemoScenariosView state={state} onBack={() => setActiveTab('settings')} />
            )}
          </main>

          <nav className="smriti-floating-nav" aria-label="Main navigation">
            {[
              { id: 'home' as const, icon: '🏠', label: t(state.language, 'navHome') },
              { id: 'routine' as const, icon: '⏰', label: t(state.language, 'navRoutine') },
              { id: 'chats' as const, icon: '💬', label: tr(state.language, 'Chats', 'बातचीत', 'Chats') },
              { id: 'connect' as const, icon: '🌱', label: t(state.language, 'navConnect') },
              { id: 'settings' as const, icon: '⚙️', label: t(state.language, 'navSettings') },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                aria-current={activeTab === item.id ? 'page' : undefined}
              >
                <span aria-hidden="true" className="text-lg">
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </div>
      )}

      <AccessibilityDrawer
        open={accessibilityOpen}
        onClose={() => setAccessibilityOpen(false)}
        settings={state.accessibility}
        language={state.language}
        onUpdateSettings={(patch) =>
          setState((prev) => ({ ...prev, accessibility: { ...prev.accessibility, ...patch } }))
        }
        onChangeLanguage={(lang: Language) => setState((prev) => ({ ...prev, language: lang }))}
      />

      <SosModal
        open={sosOpen}
        onClose={() => setSosOpen(false)}
        language={state.language}
        contacts={state.emergencyContacts}
        immediateMode={
          state.caregiverSettings.immediateSosWithoutConfirm ||
          state.saathiDevice.sosHoldMode === 'immediate'
        }
        preferredName={hi ? state.elderlyProfile.preferredNameHi : state.elderlyProfile.preferredName}
        onLogSosEvent={handleLogSos}
      />

      <ReminderNotificationModal
        routine={activeReminder}
        language={state.language}
        autoReadAloud={state.accessibility.autoReadAloud}
        onAcknowledge={(id) => handleAcknowledgeRoutine(id, 'elderly')}
        onSnooze={handleSnoozeRoutine}
        onDismiss={() => setState((prev) => ({ ...prev, activeReminderModalId: null }))}
      />
    </>
  );
}

export default App;
