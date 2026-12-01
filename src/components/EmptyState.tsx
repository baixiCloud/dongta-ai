import { ArrowRight, KeyRound, ShieldCheck, Sparkles, UserRoundCheck } from 'lucide-react';

interface EmptyStateProps {
  hasApiKey: boolean;
  hasProfile: boolean;
  onOpenSettings: () => void;
  onOpenProfile: () => void;
  onPickExample: (text: string) => void;
}

const DEMO_EXAMPLES = [
  {
    tag: '经典反话',
    text: '随便你吧，你想去就去，不用问我',
    hint: '表面放行，实际可能在等你的态度',
  },
  {
    tag: '委屈冷战',
    text: '没事，你忙你的吧，我自己睡了',
    hint: '嘴上说没事，情绪可能已经在降温了',
  },
  {
    tag: '世纪送命题',
    text: '你觉得刚走过去那个女生好看还是我好看？',
    hint: '求生欲大考，既要夸得自然又不能太假',
  },
];

export function EmptyState({
  hasApiKey,
  hasProfile,
  onOpenSettings,
  onOpenProfile,
  onPickExample,
}: EmptyStateProps) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col items-center px-4 py-8 sm:py-12 animate-fade-slide-up">
      <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-medium text-rose-700 ring-1 ring-rose-200/80">
        <Sparkles className="h-3.5 w-3.5" />
        DeepSeek 驱动 · 去 AI 味高情商回复
      </div>

      <h1 className="text-center text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
        粘贴老婆的话，秒懂她真正想要什么
      </h1>
      <p className="mt-2 max-w-xl text-center text-sm text-stone-500 sm:text-base">
        直接从微信复制单句或整段聊天记录粘贴在下方，帮你拆解潜台词、避开直男雷区，并生成多风格接地气回复。
      </p>

      {!hasApiKey && (
        <div className="mt-6 w-full rounded-2xl border border-amber-200 bg-amber-50/80 p-4 shadow-xs sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                <KeyRound className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-amber-950">
                  第一步：配置你的 DeepSeek API Key
                </h2>
                <p className="mt-0.5 text-xs leading-relaxed text-amber-800/90">
                  本应用为纯前端本地运行，API Key 与聊天记录仅保存在你的浏览器本地，不会上传到任何第三方服务器。
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-amber-700 sm:text-sm"
            >
              立即去填写 Key
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {!hasProfile && (
        <div className="mt-4 w-full rounded-2xl border border-rose-200/80 bg-white p-4 shadow-xs">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                <UserRoundCheck className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-stone-900">
                  想让回复更像你本人、不被老婆看出是 AI？
                </h2>
                <p className="mt-0.5 text-xs text-stone-500">
                  花 30 秒填写对她的称呼、她的性格雷区和你的说话口癖，自带一键预设模板。
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenProfile}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700 transition hover:bg-rose-100"
            >
              配置专属档案
            </button>
          </div>
        </div>
      )}

      <div className="mt-7 w-full">
        <div className="mb-3 flex items-center justify-between text-xs font-medium text-stone-400">
          <span>试试常见高能场景（点击填入输入框）</span>
          <span className="inline-flex items-center gap-1 text-stone-400">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
            本地存储 · 按 Esc 老板键伪装
          </span>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {DEMO_EXAMPLES.map((item) => (
            <button
              key={item.tag}
              type="button"
              onClick={() => onPickExample(item.text)}
              className="group flex flex-col justify-between rounded-2xl border border-stone-200/90 bg-white p-4 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-rose-300 hover:shadow-sm"
            >
              <div>
                <span className="inline-block rounded-md bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-600">
                  {item.tag}
                </span>
                <p className="mt-2 text-sm font-medium leading-snug text-stone-800 group-hover:text-rose-700">
                  “{item.text}”
                </p>
              </div>
              <p className="mt-2.5 text-xs text-stone-400">{item.hint}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
