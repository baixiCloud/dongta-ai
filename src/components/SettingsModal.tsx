import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Trash2,
  Upload,
  Wifi,
  X,
  XCircle,
} from 'lucide-react';
import { testDeepSeekConnection } from '../lib/deepseek';
import { exportBackup, parseAndValidateBackup } from '../lib/storage';
import type { AppSettings, BackupData, Topic, WifeProfile } from '../types';

interface SettingsModalProps {
  open: boolean;
  settings: AppSettings;
  profile: WifeProfile;
  topics: Topic[];
  onClose: () => void;
  onSaveSettings: (settings: AppSettings) => void;
  onImportBackup: (data: BackupData) => void;
  onClearAll: () => void;
  onNotify: (msg: string) => void;
}

export function SettingsModal({
  open,
  settings,
  profile,
  topics,
  onClose,
  onSaveSettings,
  onImportBackup,
  onClearAll,
  onNotify,
}: SettingsModalProps) {
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [includeApiKeyOnExport, setIncludeApiKeyOnExport] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setDraft(settings);
      setTestResult(null);
      setConfirmClear(false);
    }
  }, [open, settings]);

  if (!open) return null;

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    const res = await testDeepSeekConnection(draft);
    setTestResult({ ok: res.ok, message: res.message });
    setTesting(false);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings({
      ...draft,
      apiKey: draft.apiKey.trim(),
      baseUrl: draft.baseUrl.trim() || 'https://api.deepseek.com',
      chatModel: draft.chatModel.trim() || 'deepseek-flash',
      reasonerModel: draft.reasonerModel.trim() || 'deepseek-v4-pro',
    });
    onClose();
  };

  const handleExport = () => {
    const json = exportBackup(draft, profile, topics, includeApiKeyOnExport);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    a.href = url;
    a.download = `dongta-backup-${dateStr}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('已导出本地备份文件');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const data = parseAndValidateBackup(text);
      onImportBackup(data);
      if (data.settings) {
        setDraft((prev) => ({ ...prev, ...data.settings }));
      }
      onNotify(`恢复成功：已导入 ${data.topics.length} 个话题与专属档案`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '导入失败，请检查文件格式');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/45 p-3 backdrop-blur-xs sm:p-4">
      <div className="flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-stone-200 animate-fade-slide-up">
        <div className="flex items-center justify-between border-b border-stone-100 px-5 py-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <KeyRound className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-stone-900">DeepSeek API 与本地数据</h2>
              <p className="text-xs text-stone-500">Key 仅存于当前浏览器 localStorage，直连官方接口</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-600"
            aria-label="关闭设置"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {/* API Key */}
          <div className="space-y-3">
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-semibold text-stone-700">DeepSeek API Key</label>
                <a
                  href="https://platform.deepseek.com/api_keys"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] font-medium text-rose-600 hover:underline"
                >
                  去 DeepSeek 开放平台获取 →
                </a>
              </div>
              <div className="relative flex items-center">
                <input
                  type={showKey ? 'text' : 'password'}
                  value={draft.apiKey}
                  onChange={(e) => setDraft({ ...draft, apiKey: e.target.value })}
                  placeholder="sk-..."
                  autoComplete="off"
                  className="w-full rounded-xl border border-stone-200 py-2 pl-3.5 pr-10 text-sm text-stone-800 outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((v) => !v)}
                  className="absolute right-2.5 rounded-md p-1 text-stone-400 hover:text-stone-600"
                  aria-label={showKey ? '隐藏 API Key' : '显示 API Key'}
                >
                  {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-stone-700">
                  API Base URL（默认官方地址，支持兼容中转）
                </label>
                <input
                  type="text"
                  value={draft.baseUrl}
                  onChange={(e) => setDraft({ ...draft, baseUrl: e.target.value })}
                  placeholder="https://api.deepseek.com"
                  className="w-full rounded-xl border border-stone-200 px-3.5 py-2 text-sm text-stone-800 outline-none focus:border-rose-400"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-700">
                  日常快速模型
                </label>
                <input
                  type="text"
                  value={draft.chatModel}
                  onChange={(e) => setDraft({ ...draft, chatModel: e.target.value })}
                  placeholder="deepseek-flash"
                  className="w-full rounded-xl border border-stone-200 px-3.5 py-2 text-sm text-stone-800 outline-none focus:border-rose-400"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-700">
                  深度思考模型
                </label>
                <input
                  type="text"
                  value={draft.reasonerModel}
                  onChange={(e) => setDraft({ ...draft, reasonerModel: e.target.value })}
                  placeholder="deepseek-v4-pro"
                  className="w-full rounded-xl border border-stone-200 px-3.5 py-2 text-sm text-stone-800 outline-none focus:border-rose-400"
                />
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs text-stone-700">
              <input
                type="checkbox"
                checked={draft.defaultReasoning}
                onChange={(e) => setDraft({ ...draft, defaultReasoning: e.target.checked })}
                className="h-4 w-4 rounded border-stone-300 text-rose-600 focus:ring-rose-500"
              />
              默认开启「深度思考 V4-Pro」（也可随时在输入框下方一键切换）
            </label>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                disabled={testing}
                onClick={handleTest}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2 text-xs font-medium text-stone-700 transition hover:bg-stone-100 disabled:opacity-60"
              >
                {testing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-rose-500" />
                ) : (
                  <Wifi className="h-3.5 w-3.5 text-emerald-600" />
                )}
                测试连接
              </button>

              {testResult && (
                <span
                  className={`inline-flex items-center gap-1 text-xs font-medium ${
                    testResult.ok ? 'text-emerald-700' : 'text-rose-600'
                  }`}
                >
                  {testResult.ok ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                  ) : (
                    <XCircle className="h-4 w-4 shrink-0" />
                  )}
                  {testResult.message}
                </span>
              )}
            </div>
          </div>

          {/* Data Backup & Sync */}
          <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-3.5 space-y-3">
            <div>
              <h3 className="text-xs font-semibold text-stone-800">
                电脑 ↔ 手机同步与本地数据备份
              </h3>
              <p className="mt-0.5 text-[11px] text-stone-500">
                由于纯前端本地存储，更换设备时可通过 JSON 文件迁移专属档案与历史话题。
              </p>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs text-stone-600">
              <input
                type="checkbox"
                checked={includeApiKeyOnExport}
                onChange={(e) => setIncludeApiKeyOnExport(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-stone-300 text-rose-600"
              />
              导出备份时包含 API Key（默认不勾选，注意妥善保管导出的文件）
            </label>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100"
              >
                <Download className="h-3.5 w-3.5" />
                导出 JSON 备份
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100"
              >
                <Upload className="h-3.5 w-3.5" />
                导入 JSON 恢复
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportFile}
                className="hidden"
              />

              {!confirmClear ? (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="ml-auto inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  清空本地数据
                </button>
              ) : (
                <div className="ml-auto flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onClearAll();
                      onClose();
                    }}
                    className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-rose-700"
                  >
                    确认清空
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="rounded-lg border border-stone-200 bg-white px-2 py-1 text-xs text-stone-600"
                  >
                    取消
                  </button>
                </div>
              )}
            </div>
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
              保存设置
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
