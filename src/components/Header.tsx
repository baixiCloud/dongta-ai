import {
  Briefcase,
  HeartHandshake,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Settings,
  UserRoundCheck,
} from 'lucide-react';

interface HeaderProps {
  topicTitle: string;
  sidebarOpen: boolean;
  hasApiKey: boolean;
  hasProfile: boolean;
  onToggleMobileSidebar: () => void;
  onToggleDesktopSidebar: () => void;
  onNewTopic: () => void;
  onEnableDisguise: () => void;
  onOpenProfile: () => void;
  onOpenSettings: () => void;
}

export function Header({
  topicTitle,
  sidebarOpen,
  hasApiKey,
  hasProfile,
  onToggleMobileSidebar,
  onToggleDesktopSidebar,
  onNewTopic,
  onEnableDisguise,
  onOpenProfile,
  onOpenSettings,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between border-b border-stone-200/80 bg-white/85 px-3 backdrop-blur-md sm:px-5">
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          onClick={onToggleMobileSidebar}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-stone-600 transition hover:bg-stone-100 lg:hidden"
          aria-label="打开历史话题菜单"
        >
          <Menu className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={onToggleDesktopSidebar}
          className="hidden h-9 w-9 items-center justify-center rounded-lg text-stone-600 transition hover:bg-stone-100 lg:inline-flex"
          title={sidebarOpen ? '收起侧边栏' : '展开侧边栏'}
          aria-label={sidebarOpen ? '收起侧边栏' : '展开侧边栏'}
        >
          {sidebarOpen ? (
            <PanelLeftClose className="h-5 w-5" />
          ) : (
            <PanelLeftOpen className="h-5 w-5" />
          )}
        </button>

        <div className="flex min-w-0 items-center gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-rose-600 text-white shadow-sm">
            <HeartHandshake className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-sm font-semibold text-stone-900 sm:text-base">
                {topicTitle || '新话题'}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={onNewTopic}
          className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 transition hover:border-rose-200 hover:bg-rose-50/60 hover:text-rose-700 sm:text-sm"
          title="开启新话题"
        >
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">新话题</span>
        </button>

        <button
          type="button"
          onClick={onEnableDisguise}
          className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-600 transition hover:bg-stone-100 sm:text-sm"
          title="一键伪装成工作笔记（快捷键 Esc）"
          aria-label="老板键伪装"
        >
          <Briefcase className="h-4 w-4" />
          <span className="hidden md:inline">伪装</span>
        </button>

        <button
          type="button"
          onClick={onOpenProfile}
          className="relative inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 transition hover:border-rose-200 hover:bg-rose-50/60 sm:text-sm"
          title="设置老婆专属档案与我的说话习惯"
        >
          <UserRoundCheck className="h-4 w-4 text-rose-500" />
          <span className="hidden sm:inline">专属档案</span>
          {hasProfile && (
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" title="已配置档案" />
          )}
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          className={`relative inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition sm:text-sm ${
            hasApiKey
              ? 'border-stone-200 bg-white text-stone-700 hover:bg-stone-100'
              : 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
          }`}
          title="DeepSeek API 设置与数据备份"
        >
          <Settings className="h-4 w-4" />
          <span className="hidden sm:inline">设置</span>
          {!hasApiKey && (
            <span className="flex h-2 w-2">
              <span className="absolute inline-flex h-2 w-2 animate-ping rounded-full bg-amber-500 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-500" />
            </span>
          )}
        </button>
      </div>
    </header>
  );
}
