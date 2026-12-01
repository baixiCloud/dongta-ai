import type { AppSettings, ChatMessage } from '../types';

export function resolveEndpoint(baseUrl: string): string {
  const cleaned = (baseUrl || 'https://api.deepseek.com').trim().replace(/\/+$/, '');
  if (cleaned.endsWith('/chat/completions')) {
    return cleaned;
  }
  return `${cleaned}/chat/completions`;
}

function formatHttpError(status: number, rawBody: string): string {
  let serverDetail = '';
  try {
    const parsed = JSON.parse(rawBody) as { error?: { message?: string } };
    if (parsed?.error?.message) {
      serverDetail = `（${parsed.error.message}）`;
    }
  } catch {
    // Ignore non-JSON error bodies
  }

  switch (status) {
    case 401:
      return `API Key 无效或未填写，请检查设置中的 DeepSeek Key${serverDetail}`;
    case 402:
      return `DeepSeek 账户余额不足，请前往 DeepSeek 开放平台充值后重试${serverDetail}`;
    case 404:
      return `接口地址或模型名称不存在，请检查 Base URL 与模型配置${serverDetail}`;
    case 429:
      return `请求过于频繁或触发限流，请稍等几秒再试${serverDetail}`;
    default:
      if (status >= 500) {
        return `DeepSeek 服务暂时繁忙（HTTP ${status}），请稍后重试${serverDetail}`;
      }
      return `请求失败（HTTP ${status}）${serverDetail}`;
  }
}

export interface StreamAnalysisParams {
  settings: AppSettings;
  messages: ChatMessage[];
  useReasoner: boolean;
  signal?: AbortSignal;
  onReasoningDelta?: (delta: string) => void;
  onContentDelta?: (delta: string) => void;
}

export async function streamDeepSeekAnalysis({
  settings,
  messages,
  useReasoner,
  signal,
  onReasoningDelta,
  onContentDelta,
}: StreamAnalysisParams): Promise<void> {
  const apiKey = settings.apiKey.trim();
  if (!apiKey) {
    throw new Error('请先在右上角「设置」中填入你的 DeepSeek API Key。');
  }

  const model = useReasoner
    ? settings.reasonerModel.trim() || 'deepseek-v4-pro'
    : settings.chatModel.trim() || 'deepseek-flash';
  const isLegacyReasoner = model.toLowerCase().includes('reasoner');

  const endpoint = resolveEndpoint(settings.baseUrl);
  const requestBody: Record<string, unknown> = {
    model,
    messages,
    stream: true,
  };
  if (useReasoner) {
    if (!isLegacyReasoner) {
      requestBody.thinking = { type: 'enabled' };
      requestBody.reasoning_effort = 'high';
    }
  } else {
    if (!isLegacyReasoner) {
      requestBody.thinking = { type: 'disabled' };
      requestBody.temperature = 0.7;
    }
  }

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(requestBody),
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw new Error('网络请求失败：请检查网络连接、Base URL 或浏览器跨域设置。');
  }

  if (!response.ok) {
    const errorBody = await response.text().catch(() => '');
    throw new Error(formatHttpError(response.status, errorBody));
  }

  if (!response.body) {
    throw new Error('服务端未返回流式数据通道。');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  const processLine = (line: string) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith(':')) return;
    if (!trimmed.startsWith('data:')) return;

    const payload = trimmed.slice(5).trim();
    if (!payload || payload === '[DONE]') return;

    try {
      const parsed = JSON.parse(payload) as {
        choices?: Array<{
          delta?: {
            content?: string | null;
            reasoning_content?: string | null;
          };
        }>;
      };
      const delta = parsed.choices?.[0]?.delta;
      if (!delta) return;

      if (typeof delta.reasoning_content === 'string' && delta.reasoning_content.length > 0) {
        onReasoningDelta?.(delta.reasoning_content);
      }
      if (typeof delta.content === 'string' && delta.content.length > 0) {
        onContentDelta?.(delta.content);
      }
    } catch {
      // Ignore partial or malformed keep-alive SSE chunks
    }
  };

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';

    for (const line of lines) {
      processLine(line);
    }
  }

  buffer += decoder.decode();
  if (buffer.trim()) {
    processLine(buffer);
  }
}

export async function testDeepSeekConnection(
  settings: AppSettings
): Promise<{ ok: boolean; latencyMs: number; message: string }> {
  const apiKey = settings.apiKey.trim();
  if (!apiKey) {
    return {
      ok: false,
      latencyMs: 0,
      message: '请先填写 API Key 再测试连接。',
    };
  }

  const endpoint = resolveEndpoint(settings.baseUrl);
  const model = settings.chatModel.trim() || 'deepseek-flash';
  const startedAt = performance.now();

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: 'hi' }],
        max_tokens: 5,
        stream: false,
        ...(model.toLowerCase().includes('reasoner') ? {} : { thinking: { type: 'disabled' } }),
      }),
    });

    const latencyMs = Math.round(performance.now() - startedAt);
    if (!response.ok) {
      const errorBody = await response.text().catch(() => '');
      return {
        ok: false,
        latencyMs,
        message: formatHttpError(response.status, errorBody),
      };
    }

    return {
      ok: true,
      latencyMs,
      message: `连接成功！模型 ${model} 响应耗时 ${latencyMs} ms`,
    };
  } catch {
    return {
      ok: false,
      latencyMs: Math.round(performance.now() - startedAt),
      message: '无法连接到接口地址，请检查网络、代理或 Base URL 是否正确。',
    };
  }
}
