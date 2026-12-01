import { Heart, MessageSquareText, Plus, Trash2, X } from 'lucide-react';
import type { Topic, WifeProfile } from '../types';

interface SidebarProps {
  topics: Topic[];
  activeTopicId: string;
  profile: WifeProfile;
  desktopOpen: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onSelectTopic: (topicId: string) => void;
  onNewTopic: () => void;
  onDeleteTopic: (topicId: string) => void;
  onOpenProfile: () => void;
}

function formatRelativeTime(timestamp: number): string {
  const diffMs = Date.now() - timestamp;
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return '刚刚';
  if (diffMin < 60) return `${diffMin}分钟前`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}小时前`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}天前`;
  const date = new Date(timestamp);
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

export function Sidebar({
  topics,
  activeTopicId,
  profile,
  desktopOpen,
  mobileOpen,
  onCloseMobile,
  onSelectTopic,
  onNewTopic,
  onDeleteTopic,
  onOpenProfile,
}: SidebarProps) {
  const sortedTopics = [...topics].sort((a, b) => b.updatedAt - a.updatedAt);

  const renderContent = (isMobile: boolean) => (
    <div className="flex h-full flex-col bg-[#f5f1ed] border-r border-stone-200/80">
      <div className="flex h-14 shrink-0 items-center justify-between px-4 border-b border-stone-200/60">
        <div className="flex items-center gap-2">
          <span className="text-base font-bold tracking-tight text-stone-900">懂她 · 聊天军师</span>
        </div>
        {isMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-200/60"
            aria-label="关闭侧边栏"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <div className="p-3">
        <button
          type="button"
          onClick={() => {
            onNewTopic();
            if (isMobile) onCloseMobile();
          }}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-3 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-rose-700 active:scale-[0.99]"
        >
          <Plus className="h-4 w-4" />
          开启新话题
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-2 pb-3">
        <div className="mb-1.5 px-2 text-xs font-medium text-stone-400">
          历史话题 ({sortedTopics.length})
        </div>
        {sortedTopics.length === 0 ? (
          <div className="px-3 py-6 text-center text-xs text-stone-400">
            粘贴老婆发来的消息后，会自动保存当前话题记录
          </div>
        ) : (
          <ul className="space-y-1">
            {sortedTopics.map((topic) => {
              const isActive = topic.id === activeTopicId;
              return (
                <li key={topic.id} className="group relative">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectTopic(topic.id);
                      if (isMobile) onCloseMobile();
                    }}
                    className={`flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 pr-9 text-left transition ${
                      isActive
                        ? 'bg-white text-stone-900 shadow-xs ring-1 ring-stone-200/80'
                        : 'text-stone-600 hover:bg-white/60 hover:text-stone-900'
                    }`}
                  >
                    <MessageSquareText
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        isActive ? 'text-rose-500' : 'text-stone-400'
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">
                        {topic.title || '新话题'}
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-stone-400">
                        <span>{topic.turns.length} 轮对话</span>
                        <span>·</span>
                        <span>{formatRelativeTime(topic.updatedAt)}</span>
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteTopic(topic.id);
                    }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-stone-400 opacity-70 transition hover:bg-rose-50 hover:text-rose-600 sm:opacity-0 sm:group-hover:opacity-100"
                    title="删除话题"
                    aria-label="删除话题"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="border-t border-stone-200/80 p-3">
        <button
          type="button"
          onClick={() => {
            onOpenProfile();
            if (isMobile) onCloseMobile();
          }}
          className="flex w-full items-center gap-2.5 rounded-xl bg-white/80 p-2.5 text-left ring-1 ring-stone-200/70 transition hover:bg-white"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-500">
            <Heart className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-semibold text-stone-800">
              {profile.nickname.trim() ? `称呼：${profile.nickname.trim()}` : '未设置专属档案'}
            </div>
            <div className="truncate text-[11px] text-stone-500">
              {profile.personality.trim()
                ? profile.personality.trim()
                : '点击设置她的性格、雷区与你的口癖'}
            </div>
          </div>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {desktopOpen && (
        <aside className="hidden h-full w-68 shrink-0 lg:block">{renderContent(false)}</aside>
      )}

      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-stone-900/35 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 h-full w-72 max-w-[82vw] shadow-xl">
            {renderContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
