import { useEffect, useState } from 'react';
import { Heart, Sparkles, X } from 'lucide-react';
import { PROFILE_PRESETS } from '../lib/storage';
import type { WifeProfile } from '../types';

interface ProfileModalProps {
  open: boolean;
  profile: WifeProfile;
  onClose: () => void;
  onSave: (profile: WifeProfile) => void;
}

export function ProfileModal({ open, profile, onClose, onSave }: ProfileModalProps) {
  const [draft, setDraft] = useState<WifeProfile>(profile);

  useEffect(() => {
    if (open) {
      setDraft(profile);
    }
  }, [open, profile]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/45 p-3 backdrop-blur-xs sm:p-4">
      <div className="flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-stone-200 animate-fade-slide-up">
        <div className="flex items-center justify-between border-b border-stone-100 px-5 py-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <Heart className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-stone-900">专属档案（防 AI 味核心）</h2>
              <p className="text-xs text-stone-500">每次解读都会自动代入以下信息，仅保存在本地</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-600"
            aria-label="关闭档案弹窗"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {/* Presets */}
          <div className="rounded-xl bg-rose-50/60 p-3 ring-1 ring-rose-100">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-rose-800">
              <Sparkles className="h-3.5 w-3.5" />
              懒人快捷预设（点击一键填充后可再微调）
            </div>
            <div className="flex flex-wrap gap-2">
              {PROFILE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setDraft(preset.profile)}
                  className="rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-100/70"
                  title={preset.description}
                >
                  {preset.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-700">
              平时对她的称呼
            </label>
            <input
              type="text"
              value={draft.nickname}
              onChange={(e) => setDraft({ ...draft, nickname: e.target.value })}
              placeholder="例如：老婆、宝宝、小陈（没填则回复里不乱叫“亲爱的”）"
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2 text-sm text-stone-800 outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-700">
              她的性格特点
            </label>
            <textarea
              rows={2}
              value={draft.personality}
              onChange={(e) => setDraft({ ...draft, personality: e.target.value })}
              placeholder="例如：嘴硬心软、注重仪式感、生气时不爱说话爱说反话"
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2 text-sm text-stone-800 outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-700">
              已知雷区 / 敏感点
            </label>
            <textarea
              rows={2}
              value={draft.minefields}
              onChange={(e) => setDraft({ ...draft, minefields: e.target.value })}
              placeholder="例如：讨厌敷衍回“哦/行”、讨厌在情绪头上跟她讲道理、别提她闺蜜"
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2 text-sm text-stone-800 outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-700">
              近期背景 / 相处近况
            </label>
            <textarea
              rows={2}
              value={draft.recentContext}
              onChange={(e) => setDraft({ ...draft, recentContext: e.target.value })}
              placeholder="例如：最近她工作压力大/刚出差回来/正在准备纪念日"
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2 text-sm text-stone-800 outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-700">
              我的平时说话风格 / 口癖 / 字数偏好
            </label>
            <textarea
              rows={2}
              value={draft.myStyle}
              onChange={(e) => setDraft({ ...draft, myStyle: e.target.value })}
              placeholder="例如：微信聊天习惯发短句、不爱用感叹号和长篇大论、平时爱自黑逗她笑"
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2 text-sm text-stone-800 outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100"
            />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-stone-100 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-stone-200 px-4 py-2 text-sm font-medium text-stone-600 hover:bg-stone-50"
            >
              取消
            </button>
            <button
              type="submit"
              className="rounded-xl bg-rose-600 px-5 py-2 text-sm font-semibold text-white shadow-xs hover:bg-rose-700"
            >
              保存档案
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
