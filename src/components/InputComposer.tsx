import { useEffect, useRef, useState } from 'react';
import {
  Brain,
  ClipboardPaste,
  PlusCircle,
  Send,
  Square,
  X,
} from 'lucide-react';
import { readTextFromClipboard } from '../lib/clipboard';

interface InputComposerProps {
  value: string;
  onChange: (value: string) => void;
  useReasoner: boolean;
  onToggleReasoner: () => void;
  isStreaming: boolean;
  onSubmit: (wifeMessage: string, userIntent?: string) => void;
  onStop: () => void;
  onNotify: (msg: string) => void;
}

export function InputComposer({
  value,
  onChange,
  useReasoner,
  onToggleReasoner,
  isStreaming,
  onSubmit,
  onStop,
  onNotify,
}: InputComposerProps) {
  const [showIntent, setShowIntent] = useState(false);
  const [intent, setIntent] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [value]);

  const handlePasteClick = async () => {
    const clip = await readTextFromClipboard();
    if (clip === null) {
      onNotify('浏览器未授予剪贴板读取权限，请长按输入框手动粘贴');
      textareaRef.current?.focus();
      return;
    }
    if (!clip.trim()) {
      onNotify('剪贴板里暂时没有文字内容');
      return;
    }
    onChange(clip);
    textareaRef.current?.focus();
    onNotify('已从剪贴板粘贴');
  };

  const triggerSend = () => {
    if (isStreaming) return;
    const trimmed = value.trim();
    if (!trimmed) return;
    onSubmit(trimmed, showIntent && intent.trim() ? intent.trim() : undefined);
    setIntent('');
    setShowIntent(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      triggerSend();
    }
  };

  return (
    <div className="sticky bottom-0 z-10 border-t border-stone-200/80 bg-[#faf8f6]/95 px-3 pt-2.5 safe-pb backdrop-blur-md sm:px-5">
      <div className="mx-auto max-w-3xl">
        {showIntent && (
          <div className="mb-2 flex items-center gap-2 rounded-xl border border-rose-200/80 bg-white px-3 py-2 shadow-2xs">
            <span className="shrink-0 text-xs font-medium text-rose-600">我的情况/约束：</span>
            <input
              type="text"
              value={intent}
              onChange={(e) => setIntent(e.target.value)}
              placeholder="例如：今晚确实得加班回不去，但周六可以陪她去逛街"
              className="min-w-0 flex-1 bg-transparent text-xs text-stone-800 outline-none placeholder:text-stone-400 sm:text-sm"
            />
            <button
              type="button"
              onClick={() => {
                setShowIntent(false);
                setIntent('');
              }}
              className="rounded p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-600"
              aria-label="收起补充意图"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <div className="rounded-2xl border border-stone-200 bg-white p-2.5 shadow-sm transition focus-within:border-rose-300 focus-within:ring-2 focus-within:ring-rose-100">
          <textarea
            ref={textareaRef}
            rows={2}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="复制老婆发来的消息粘贴在这里（支持单句或微信多条记录）..."
            className="max-h-44 w-full resize-none bg-transparent px-1.5 py-1 text-sm leading-relaxed text-stone-800 outline-none placeholder:text-stone-400 sm:text-[15px]"
          />

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handlePasteClick}
                className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-xs font-medium text-stone-700 transition hover:bg-stone-100"
                title="一键读取剪贴板内容"
              >
                <ClipboardPaste className="h-3.5 w-3.5 text-rose-500" />
                一键粘贴
              </button>

              {!showIntent && (
                <button
                  type="button"
                  onClick={() => setShowIntent(true)}
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-600 transition hover:border-rose-200 hover:text-rose-600"
                  title="补充你的真实情况或回复约束"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  补充我的想法
                </button>
              )}

              <button
                type="button"
                onClick={onToggleReasoner}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                  useReasoner
                    ? 'border-indigo-300 bg-indigo-50 text-indigo-700 shadow-2xs'
                    : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                }`}
                title="复杂吵架/送命题开启 DeepSeek-V4-Pro 深度推理"
              >
                <Brain className={`h-3.5 w-3.5 ${useReasoner ? 'text-indigo-600' : 'text-stone-400'}`} />
                深度思考 V4-Pro
              </button>
            </div>

            <div className="flex items-center gap-2">
              <span className="hidden text-[11px] text-stone-400 sm:inline">Ctrl+Enter 发送</span>
              {isStreaming ? (
                <button
                  type="button"
                  onClick={onStop}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-stone-800 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-stone-900 sm:text-sm"
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                  停止
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!value.trim()}
                  onClick={triggerSend}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:bg-stone-300 sm:text-sm"
                >
                  <Send className="h-3.5 w-3.5" />
                  解读并生成
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
