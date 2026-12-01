import { useState } from 'react';
import {
  AlertTriangle,
  Brain,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Edit3,
  Loader2,
  MessageCircleHeart,
  RefreshCw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { copyTextToClipboard } from '../lib/clipboard';
import type { RiskLevel, Turn } from '../types';

interface AnalysisCardProps {
  turn: Turn;
  onSelectReply: (turnId: string, replyId: string, content: string) => void;
  onUpdateSentReply: (turnId: string, sentReply: string) => void;
  onRegenerate: (turnId: string, newIntent?: string) => void;
  onOpenSettings: () => void;
}

const RISK_META: Record<
  RiskLevel,
  { label: string; dotClass: string; badgeClass: string }
> = {
  safe: {
    label: '安全 · 氛围正常',
    dotClass: 'bg-emerald-500',
    badgeClass: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  },
  mild: {
    label: '轻微试探 / 撒娇',
    dotClass: 'bg-amber-400',
    badgeClass: 'bg-amber-50 text-amber-800 ring-amber-200',
  },
  warning: {
    label: '情绪升温 · 需重视',
    dotClass: 'bg-orange-500',
    badgeClass: 'bg-orange-50 text-orange-800 ring-orange-200',
  },
  danger: {
    label: '高危雷区 · 稳住别冲动',
    dotClass: 'bg-rose-600',
    badgeClass: 'bg-rose-50 text-rose-700 ring-rose-200',
  },
};

export function AnalysisCard({
  turn,
  onSelectReply,
  onUpdateSentReply,
  onRegenerate,
  onOpenSettings,
}: AnalysisCardProps) {
  const [reasoningOpen, setReasoningOpen] = useState(turn.status === 'streaming' && turn.isReasoner);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingSent, setEditingSent] = useState(false);
  const [sentDraft, setSentDraft] = useState(turn.sentReply ?? '');
  const [showRewriteBox, setShowRewriteBox] = useState(false);
  const [rewriteIntent, setRewriteIntent] = useState(turn.userIntent ?? '');

  const isStreaming = turn.status === 'streaming';
  const riskMeta = RISK_META[turn.analysis.riskLevel] || RISK_META.safe;

  const handleCopy = async (replyId: string, content: string) => {
    const ok = await copyTextToClipboard(content);
    if (ok) {
      setCopiedId(replyId);
      onSelectReply(turn.id, replyId, content);
      setSentDraft(content);
      window.setTimeout(() => {
        setCopiedId((curr) => (curr === replyId ? null : curr));
      }, 2000);
    }
  };

  const handleSaveCustomSent = () => {
    onUpdateSentReply(turn.id, sentDraft.trim());
    setEditingSent(false);
  };

  return (
    <div className="space-y-4 animate-fade-slide-up">
      {/* 1. Wife's original message bubble */}
      <div className="flex justify-end">
        <div className="max-w-[92%] sm:max-w-[82%] rounded-2xl rounded-tr-sm border border-rose-200/80 bg-rose-50/90 px-4 py-3 shadow-xs">
          <div className="mb-1 flex items-center justify-between gap-3 text-[11px] font-medium text-rose-600">
            <span>老婆发来的内容</span>
            <span className="text-rose-400">
              {new Date(turn.createdAt).toLocaleTimeString('zh-CN', {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
          </div>
          <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-stone-800 sm:text-[15px]">
            {turn.wifeMessage}
          </p>
          {turn.userIntent && (
            <div className="mt-2 rounded-lg bg-white/80 px-2.5 py-1.5 text-xs text-stone-600 ring-1 ring-rose-200/60">
              <span className="font-medium text-stone-700">我的真实情况/约束：</span>
              {turn.userIntent}
            </div>
          )}
        </div>
      </div>

      {/* 2. DeepSeek AI Analysis & Replies */}
      <div className="rounded-2xl border border-stone-200/90 bg-white p-4 shadow-xs sm:p-5">
        {/* Error state */}
        {turn.status === 'error' && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              <div className="flex-1">
                <p className="font-semibold">解读中断或请求失败</p>
                <p className="mt-1 text-xs leading-relaxed text-rose-700">
                  {turn.errorMessage || '发生未知错误，请重试。'}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onRegenerate(turn.id, turn.userIntent)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-700"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    重新生成
                  </button>
                  <button
                    type="button"
                    onClick={onOpenSettings}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
                  >
                    检查 API 设置
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* R1 Reasoning collapsible panel */}
        {(turn.reasoning || (isStreaming && turn.isReasoner && !turn.rawContent)) && (
          <div className="mb-4 overflow-hidden rounded-xl border border-indigo-200/80 bg-indigo-50/50">
            <button
              type="button"
              onClick={() => setReasoningOpen((prev) => !prev)}
              className="flex w-full items-center justify-between px-3.5 py-2 text-left text-xs font-medium text-indigo-800 hover:bg-indigo-50"
            >
              <span className="inline-flex items-center gap-1.5">
                {isStreaming && !turn.rawContent ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" />
                ) : (
                  <Brain className="h-3.5 w-3.5 text-indigo-600" />
                )}
                DeepSeek 深度思考过程
              </span>
              {reasoningOpen ? (
                <ChevronUp className="h-4 w-4 text-indigo-500" />
              ) : (
                <ChevronDown className="h-4 w-4 text-indigo-500" />
              )}
            </button>
            {reasoningOpen && (
              <div className="max-h-56 overflow-y-auto border-t border-indigo-100 px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap text-indigo-900/80">
                {turn.reasoning || '正在深度推演她的心理状态...'}
              </div>
            )}
          </div>
        )}

        {/* Initial loading before first token */}
        {isStreaming && !turn.rawContent && !turn.reasoning && (
          <div className="flex items-center gap-2.5 py-4 text-sm text-stone-500">
            <Loader2 className="h-4 w-4 animate-spin text-rose-500" />
            <span>正在结合语气和上下文解读中...</span>
          </div>
        )}

        {/* Risk Radar Header */}
        {(turn.analysis.moodLabel || turn.analysis.subtext) && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${riskMeta.badgeClass}`}
              >
                <span className={`h-2 w-2 rounded-full ${riskMeta.dotClass}`} />
                {riskMeta.label}
              </span>
              {turn.analysis.moodLabel && (
                <span className="text-sm font-semibold text-stone-800">
                  {turn.analysis.moodLabel}
                </span>
              )}
            </div>
            <span className="inline-flex items-center gap-1 rounded-md bg-stone-100 px-2 py-0.5 text-[11px] text-stone-500">
              {turn.isReasoner ? (
                <>
                  <Brain className="h-3 w-3 text-indigo-500" />
                  深度推理 · {turn.modelUsed || 'deepseek-v4-pro'}
                </>
              ) : (
                <>
                  <Sparkles className="h-3 w-3 text-rose-500" />
                  {turn.modelUsed || 'deepseek-flash'}
                </>
              )}
            </span>
          </div>
        )}

        {/* Subtext */}
        {turn.analysis.subtext && (
          <div className="mb-4">
            <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-stone-500">
              <MessageCircleHeart className="h-4 w-4 text-rose-500" />
              潜台词解读
            </div>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-stone-700 sm:text-[15px]">
              {turn.analysis.subtext}
            </p>
          </div>
        )}

        {/* Warnings */}
        {turn.analysis.warnings.length > 0 && (
          <div className="mb-5 rounded-xl border border-rose-200/80 bg-rose-50/60 p-3.5">
            <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-rose-700">
              <ShieldAlert className="h-4 w-4" />
              避坑提醒（千万别这么回）
            </div>
            <ul className="space-y-1 text-xs leading-relaxed text-rose-900/90 sm:text-sm">
              {turn.analysis.warnings.map((w, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-400" />
                  <span>{w}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Fallback if unformatted output */}
        {turn.analysis.rawFallback && (
          <div className="mb-4 whitespace-pre-wrap rounded-xl bg-stone-50 p-3.5 text-sm leading-relaxed text-stone-700">
            {turn.analysis.rawFallback}
          </div>
        )}

        {/* Reply options grid */}
        {turn.analysis.replies.length > 0 && (
          <div>
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-xs font-semibold text-stone-500">
                可直接复制的回复（点击复制即记入下轮上下文）
              </span>
              {isStreaming && (
                <span className="inline-flex items-center gap-1 text-xs text-rose-500">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  生成中
                </span>
              )}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {turn.analysis.replies.map((reply) => {
                const isSelected = turn.selectedReplyId === reply.id;
                const justCopied = copiedId === reply.id;
                return (
                  <div
                    key={reply.id}
                    className={`flex flex-col justify-between rounded-xl border p-3.5 transition ${
                      isSelected
                        ? 'border-emerald-300 bg-emerald-50/40 ring-1 ring-emerald-200'
                        : 'border-stone-200/90 bg-stone-50/50 hover:border-rose-200 hover:bg-white'
                    }`}
                  >
                    <div>
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="inline-flex items-center rounded-md bg-white px-2 py-0.5 text-xs font-semibold text-stone-700 ring-1 ring-stone-200/80">
                          {reply.style}
                        </span>
                        {isSelected && (
                          <span className="text-[11px] font-medium text-emerald-700">
                            ✓ 已选 · 已记入上下文
                          </span>
                        )}
                      </div>
                      <p className="whitespace-pre-wrap text-sm leading-relaxed text-stone-800">
                        {reply.content || '...'}
                      </p>
                    </div>

                    <div className="mt-3 flex justify-end">
                      <button
                        type="button"
                        disabled={!reply.content}
                        onClick={() => handleCopy(reply.id, reply.content)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition disabled:opacity-40 ${
                          justCopied
                            ? 'bg-emerald-600 text-white'
                            : isSelected
                              ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                              : 'bg-rose-600 text-white shadow-xs hover:bg-rose-700'
                        }`}
                      >
                        {justCopied ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            已复制
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            一键复制
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Footer: recorded sent reply + regenerate with new intent */}
        {turn.status === 'done' && (
          <div className="mt-4 border-t border-stone-100 pt-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
                {turn.sentReply ? (
                  <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-1 text-emerald-800">
                    已记录我回的话：“{turn.sentReply.slice(0, 26)}
                    {turn.sentReply.length > 26 ? '…' : ''}”
                  </span>
                ) : (
                  <span>复制一条回复，或手动补充你实际发送的内容</span>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSentDraft(turn.sentReply ?? '');
                    setEditingSent((v) => !v);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-stone-600 hover:text-rose-600"
                >
                  <Edit3 className="h-3 w-3" />
                  {turn.sentReply ? '修改我回的话' : '手填我回的话'}
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setRewriteIntent(turn.userIntent ?? '');
                  setShowRewriteBox((v) => !v);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-stone-600 transition hover:border-rose-200 hover:text-rose-600"
              >
                <RefreshCw className="h-3 w-3" />
                换一批 / 按新想法重写
              </button>
            </div>

            {editingSent && (
              <div className="mt-2.5 flex flex-col gap-2 rounded-xl bg-stone-50 p-2.5 sm:flex-row">
                <input
                  type="text"
                  value={sentDraft}
                  onChange={(e) => setSentDraft(e.target.value)}
                  placeholder="输入你实际发给老婆的话（方便下一轮衔接上下文）"
                  className="flex-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs text-stone-800 outline-none focus:border-rose-400"
                />
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={handleSaveCustomSent}
                    className="rounded-lg bg-stone-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-stone-900"
                  >
                    保存
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingSent(false)}
                    className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs text-stone-600 hover:bg-stone-100"
                  >
                    取消
                  </button>
                </div>
              </div>
            )}

            {showRewriteBox && (
              <div className="mt-2.5 flex flex-col gap-2 rounded-xl bg-rose-50/50 p-2.5 ring-1 ring-rose-100 sm:flex-row">
                <input
                  type="text"
                  value={rewriteIntent}
                  onChange={(e) => setRewriteIntent(e.target.value)}
                  placeholder="补充你的真实情况/约束（留空则直接换一批），例如：今晚真得加班，周末补偿她"
                  className="flex-1 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs text-stone-800 outline-none focus:border-rose-400"
                />
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setShowRewriteBox(false);
                      onRegenerate(turn.id, rewriteIntent.trim() || undefined);
                    }}
                    className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-700"
                  >
                    重新生成
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowRewriteBox(false)}
                    className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs text-stone-600 hover:bg-stone-100"
                  >
                    取消
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
