import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnalysisCard } from './components/AnalysisCard';
import { DisguiseView } from './components/DisguiseView';
import { EmptyState } from './components/EmptyState';
import { Header } from './components/Header';
import { InputComposer } from './components/InputComposer';
import { ProfileModal } from './components/ProfileModal';
import { SettingsModal } from './components/SettingsModal';
import { Sidebar } from './components/Sidebar';
import { streamDeepSeekAnalysis } from './lib/deepseek';
import { createEmptyAnalysis, parseStreamingAnalysis } from './lib/parser';
import { buildMessages } from './lib/prompt';
import {
  clearAllStorage,
  DEFAULT_PROFILE,
  DEFAULT_SETTINGS,
  hasConfiguredProfile,
  loadProfile,
  loadSettings,
  loadTopics,
  saveProfile,
  saveSettings,
  saveTopics,
} from './lib/storage';
import type { AppSettings, BackupData, Topic, Turn, WifeProfile } from './types';

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function createEmptyTopic(): Topic {
  const now = Date.now();
  return {
    id: createId(),
    title: '新话题',
    turns: [],
    createdAt: now,
    updatedAt: now,
  };
}

function deriveTopicTitle(message: string): string {
  const singleLine = message.replace(/\s+/g, ' ').trim();
  if (!singleLine) return '新话题';
  return singleLine.length > 18 ? `${singleLine.slice(0, 18)}…` : singleLine;
}

export function App() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [profile, setProfile] = useState<WifeProfile>(() => loadProfile());
  const [topics, setTopics] = useState<Topic[]>(() => {
    const loaded = loadTopics();
    return loaded.length > 0 ? loaded : [createEmptyTopic()];
  });
  const [activeTopicId, setActiveTopicId] = useState<string>(() => {
    const loaded = loadTopics();
    if (loaded.length > 0) {
      const sorted = [...loaded].sort((a, b) => b.updatedAt - a.updatedAt);
      return sorted[0].id;
    }
    return '';
  });

  // Sync activeTopicId if empty on initial mount
  useEffect(() => {
    if (!activeTopicId && topics.length > 0) {
      setActiveTopicId(topics[0].id);
    }
  }, [activeTopicId, topics]);

  const [inputText, setInputText] = useState('');
  const [useReasoner, setUseReasoner] = useState<boolean>(() => loadSettings().defaultReasoning);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [disguiseMode, setDisguiseMode] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const scrollBottomRef = useRef<HTMLDivElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2600);
  }, []);

  // Persist to localStorage
  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveProfile(profile);
  }, [profile]);

  useEffect(() => {
    saveTopics(topics);
  }, [topics]);

  // Global Esc shortcut: close modal first, otherwise toggle disguise mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (profileOpen) {
        setProfileOpen(false);
        return;
      }
      if (settingsOpen) {
        setSettingsOpen(false);
        return;
      }
      if (mobileSidebarOpen) {
        setMobileSidebarOpen(false);
        return;
      }
      setDisguiseMode((prev) => !prev);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [profileOpen, settingsOpen, mobileSidebarOpen]);

  const activeTopic = useMemo(
    () => topics.find((t) => t.id === activeTopicId) ?? topics[0],
    [topics, activeTopicId]
  );

  const isStreaming = useMemo(
    () => Boolean(activeTopic?.turns.some((t) => t.status === 'streaming')),
    [activeTopic]
  );

  const updateTurnInTopic = useCallback(
    (topicId: string, turnId: string, updater: (turn: Turn) => Turn) => {
      setTopics((prev) =>
        prev.map((topic) =>
          topic.id === topicId
            ? {
                ...topic,
                updatedAt: Date.now(),
                turns: topic.turns.map((turn) => (turn.id === turnId ? updater(turn) : turn)),
              }
            : topic
        )
      );
    },
    []
  );

  const runAnalysisStream = useCallback(
    async (
      topicId: string,
      turnId: string,
      historyTurns: Turn[],
      wifeMessage: string,
      userIntent: string | undefined,
      reasonerEnabled: boolean,
      excludeTurnId?: string
    ) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      const messages = buildMessages(
        historyTurns,
        wifeMessage,
        userIntent,
        profile,
        excludeTurnId
      );

      let reasoningAcc = '';
      let contentAcc = '';

      try {
        await streamDeepSeekAnalysis({
          settings,
          messages,
          useReasoner: reasonerEnabled,
          signal: controller.signal,
          onReasoningDelta: (delta) => {
            reasoningAcc += delta;
            updateTurnInTopic(topicId, turnId, (t) => ({
              ...t,
              reasoning: reasoningAcc,
            }));
          },
          onContentDelta: (delta) => {
            contentAcc += delta;
            const parsed = parseStreamingAnalysis(contentAcc);
            updateTurnInTopic(topicId, turnId, (t) => ({
              ...t,
              rawContent: contentAcc,
              analysis: parsed,
            }));
          },
        });

        const finalParsed = parseStreamingAnalysis(contentAcc);
        updateTurnInTopic(topicId, turnId, (t) => ({
          ...t,
          rawContent: contentAcc,
          analysis: finalParsed,
          status: 'done',
        }));
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          updateTurnInTopic(topicId, turnId, (t) => ({
            ...t,
            status: t.rawContent ? 'done' : 'error',
            errorMessage: t.rawContent ? undefined : '已手动停止生成',
          }));
          return;
        }
        const message = err instanceof Error ? err.message : '请求 DeepSeek 失败，请重试';
        updateTurnInTopic(topicId, turnId, (t) => ({
          ...t,
          status: 'error',
          errorMessage: message,
        }));
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
      }
    },
    [profile, settings, updateTurnInTopic]
  );

  const handleSend = (wifeMessage: string, userIntent?: string) => {
    if (!settings.apiKey.trim()) {
      showToast('请先在设置中填写 DeepSeek API Key');
      setSettingsOpen(true);
      return;
    }

    const targetTopic = activeTopic ?? createEmptyTopic();
    const turnId = createId();
    const modelUsed = useReasoner
      ? settings.reasonerModel || 'deepseek-v4-pro'
      : settings.chatModel || 'deepseek-flash';

    const newTurn: Turn = {
      id: turnId,
      wifeMessage,
      userIntent,
      modelUsed,
      isReasoner: useReasoner,
      reasoning: '',
      rawContent: '',
      analysis: createEmptyAnalysis(),
      status: 'streaming',
      createdAt: Date.now(),
    };

    const existingTurns = targetTopic.turns;
    setTopics((prev) => {
      const exists = prev.some((t) => t.id === targetTopic.id);
      const updatedTopic: Topic = {
        ...targetTopic,
        title: targetTopic.turns.length === 0 ? deriveTopicTitle(wifeMessage) : targetTopic.title,
        turns: [...targetTopic.turns, newTurn],
        updatedAt: Date.now(),
      };
      if (exists) {
        return prev.map((t) => (t.id === targetTopic.id ? updatedTopic : t));
      }
      return [updatedTopic, ...prev];
    });
    setActiveTopicId(targetTopic.id);
    setInputText('');

    window.setTimeout(() => {
      scrollBottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, 60);

    void runAnalysisStream(
      targetTopic.id,
      turnId,
      existingTurns,
      wifeMessage,
      userIntent,
      useReasoner
    );
  };

  const handleRegenerateTurn = (turnId: string, newIntent?: string) => {
    if (!activeTopic) return;
    if (!settings.apiKey.trim()) {
      showToast('请先在设置中填写 DeepSeek API Key');
      setSettingsOpen(true);
      return;
    }
    const turnIndex = activeTopic.turns.findIndex((t) => t.id === turnId);
    if (turnIndex === -1) return;

    const targetTurn = activeTopic.turns[turnIndex];
    const priorTurns = activeTopic.turns.slice(0, turnIndex);
    const modelUsed = useReasoner
      ? settings.reasonerModel || 'deepseek-v4-pro'
      : settings.chatModel || 'deepseek-flash';

    updateTurnInTopic(activeTopic.id, turnId, (t) => ({
      ...t,
      userIntent: newIntent,
      modelUsed,
      isReasoner: useReasoner,
      reasoning: '',
      rawContent: '',
      analysis: createEmptyAnalysis(),
      selectedReplyId: undefined,
      sentReply: undefined,
      status: 'streaming',
      errorMessage: undefined,
    }));

    void runAnalysisStream(
      activeTopic.id,
      turnId,
      priorTurns,
      targetTurn.wifeMessage,
      newIntent,
      useReasoner,
      turnId
    );
  };

  const handleStopStreaming = () => {
    abortRef.current?.abort();
  };

  const handleSelectReply = (turnId: string, replyId: string, content: string) => {
    if (!activeTopic) return;
    updateTurnInTopic(activeTopic.id, turnId, (t) => ({
      ...t,
      selectedReplyId: replyId,
      sentReply: content,
    }));
    showToast('已复制回复，并自动记入下轮上下文');
  };

  const handleUpdateSentReply = (turnId: string, sentReply: string) => {
    if (!activeTopic) return;
    updateTurnInTopic(activeTopic.id, turnId, (t) => ({
      ...t,
      sentReply: sentReply || undefined,
      selectedReplyId: undefined,
    }));
    showToast('已更新实际发出的回复');
  };

  const handleNewTopic = () => {
    if (activeTopic && activeTopic.turns.length === 0) {
      showToast('当前已经是新话题了');
      return;
    }
    abortRef.current?.abort();
    const fresh = createEmptyTopic();
    setTopics((prev) => [fresh, ...prev]);
    setActiveTopicId(fresh.id);
    setInputText('');
  };

  const handleDeleteTopic = (topicId: string) => {
    setTopics((prev) => {
      const remaining = prev.filter((t) => t.id !== topicId);
      if (remaining.length === 0) {
        const fresh = createEmptyTopic();
        setActiveTopicId(fresh.id);
        return [fresh];
      }
      if (topicId === activeTopicId) {
        const sorted = [...remaining].sort((a, b) => b.updatedAt - a.updatedAt);
        setActiveTopicId(sorted[0].id);
      }
      return remaining;
    });
    showToast('已删除话题');
  };

  const handleImportBackup = (data: BackupData) => {
    if (data.settings) {
      setSettings((prev) => ({ ...prev, ...data.settings }));
    }
    setProfile(data.profile);
    if (data.topics.length > 0) {
      setTopics(data.topics);
      const sorted = [...data.topics].sort((a, b) => b.updatedAt - a.updatedAt);
      setActiveTopicId(sorted[0].id);
    }
  };

  const handleClearAll = () => {
    abortRef.current?.abort();
    clearAllStorage();
    const fresh = createEmptyTopic();
    setSettings(DEFAULT_SETTINGS);
    setProfile(DEFAULT_PROFILE);
    setTopics([fresh]);
    setActiveTopicId(fresh.id);
    setUseReasoner(false);
    showToast('已清空全部本地数据');
  };

  if (disguiseMode) {
    return <DisguiseView onExit={() => setDisguiseMode(false)} />;
  }

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-[#faf8f6]">
      <Sidebar
        topics={topics}
        activeTopicId={activeTopic?.id ?? ''}
        profile={profile}
        desktopOpen={desktopSidebarOpen}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onSelectTopic={(id) => {
          abortRef.current?.abort();
          setActiveTopicId(id);
        }}
        onNewTopic={handleNewTopic}
        onDeleteTopic={handleDeleteTopic}
        onOpenProfile={() => setProfileOpen(true)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          topicTitle={activeTopic?.title ?? '新话题'}
          sidebarOpen={desktopSidebarOpen}
          hasApiKey={Boolean(settings.apiKey.trim())}
          hasProfile={hasConfiguredProfile(profile)}
          onToggleMobileSidebar={() => setMobileSidebarOpen(true)}
          onToggleDesktopSidebar={() => setDesktopSidebarOpen((v) => !v)}
          onNewTopic={handleNewTopic}
          onEnableDisguise={() => setDisguiseMode(true)}
          onOpenProfile={() => setProfileOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
        />

        <main className="flex-1 overflow-y-auto">
          {!activeTopic || activeTopic.turns.length === 0 ? (
            <EmptyState
              hasApiKey={Boolean(settings.apiKey.trim())}
              hasProfile={hasConfiguredProfile(profile)}
              onOpenSettings={() => setSettingsOpen(true)}
              onOpenProfile={() => setProfileOpen(true)}
              onPickExample={(text) => setInputText(text)}
            />
          ) : (
            <div className="mx-auto max-w-3xl space-y-6 px-3 py-5 sm:px-5 sm:py-6">
              {activeTopic.turns.map((turn) => (
                <AnalysisCard
                  key={turn.id}
                  turn={turn}
                  onSelectReply={handleSelectReply}
                  onUpdateSentReply={handleUpdateSentReply}
                  onRegenerate={handleRegenerateTurn}
                  onOpenSettings={() => setSettingsOpen(true)}
                />
              ))}
              <div ref={scrollBottomRef} className="h-2" />
            </div>
          )}
        </main>

        <InputComposer
          value={inputText}
          onChange={setInputText}
          useReasoner={useReasoner}
          onToggleReasoner={() => setUseReasoner((v) => !v)}
          isStreaming={isStreaming}
          onSubmit={handleSend}
          onStop={handleStopStreaming}
          onNotify={showToast}
        />
      </div>

      <ProfileModal
        open={profileOpen}
        profile={profile}
        onClose={() => setProfileOpen(false)}
        onSave={(next) => {
          setProfile(next);
          showToast('已保存专属档案');
        }}
      />

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        profile={profile}
        topics={topics}
        onClose={() => setSettingsOpen(false)}
        onSaveSettings={(next) => {
          setSettings(next);
          setUseReasoner(next.defaultReasoning);
          showToast('已保存 DeepSeek 设置');
        }}
        onImportBackup={handleImportBackup}
        onClearAll={handleClearAll}
        onNotify={showToast}
      />

      {toast && (
        <div className="pointer-events-none fixed left-1/2 top-16 z-50 -translate-x-1/2 rounded-full bg-stone-900/90 px-4 py-2 text-xs font-medium text-white shadow-lg backdrop-blur-xs animate-fade-slide-up sm:text-sm">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
