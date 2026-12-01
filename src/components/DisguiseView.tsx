import { useState } from 'react';
import { CheckSquare, FileText, RotateCcw, Square } from 'lucide-react';

interface DisguiseViewProps {
  onExit: () => void;
}

const INITIAL_TODOS = [
  { id: 1, text: '核对 Q4 季度项目里程碑与排期表', done: true },
  { id: 2, text: '整理周会纪要并同步各端接口联调进展', done: false },
  { id: 3, text: '复盘线上监控日志与性能优化清单', done: false },
  { id: 4, text: '更新下周需求评审文档初稿', done: false },
];

export function DisguiseView({ onExit }: DisguiseViewProps) {
  const [todos, setTodos] = useState(INITIAL_TODOS);
  const [notes, setNotes] = useState(
    '1. 重点跟进本周迭代交付节奏，优先解决主链路延迟。\n2. 下午三点与产品对齐下周需求优先级，提前准备评估工时。'
  );

  const toggleTodo = (id: number) => {
    setTodos((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  };

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-800">
      <header className="flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-8">
        <div className="flex items-center gap-2">
          <FileText className="h-5 w-5 text-slate-600" />
          <span className="text-sm font-semibold text-slate-800 sm:text-base">
            工作备忘录 · 每日待办与周报草稿
          </span>
        </div>
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100"
          title="返回聊天助手（快捷键 Esc）"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          返回 (Esc)
        </button>
      </header>

      <main className="mx-auto max-w-3xl space-y-6 p-4 sm:p-8">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <h2 className="mb-3 text-sm font-semibold text-slate-700">今日待办清单</h2>
          <ul className="space-y-2.5">
            {todos.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => toggleTodo(item.id)}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-sm transition hover:bg-slate-50"
                >
                  {item.done ? (
                    <CheckSquare className="h-4 w-4 shrink-0 text-slate-500" />
                  ) : (
                    <Square className="h-4 w-4 shrink-0 text-slate-400" />
                  )}
                  <span className={item.done ? 'text-slate-400 line-through' : 'text-slate-700'}>
                    {item.text}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <h2 className="mb-2 text-sm font-semibold text-slate-700">周报随手记</h2>
          <textarea
            rows={6}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full resize-none rounded-lg border border-slate-200 p-3 text-sm leading-relaxed text-slate-700 outline-none focus:border-slate-400"
          />
        </section>
      </main>
    </div>
  );
}
