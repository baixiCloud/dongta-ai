import type { AppSettings, BackupData, Topic, WifeProfile } from '../types';

const STORAGE_KEYS = {
  settings: 'dongta_settings_v1',
  profile: 'dongta_profile_v1',
  topics: 'dongta_topics_v1',
} as const;

export const DEFAULT_SETTINGS: AppSettings = {
  apiKey: '',
  baseUrl: 'https://api.deepseek.com',
  chatModel: 'deepseek-flash',
  reasonerModel: 'deepseek-v4-pro',
  defaultReasoning: false,
};

export const DEFAULT_PROFILE: WifeProfile = {
  nickname: '',
  personality: '',
  minefields: '',
  recentContext: '',
  myStyle: '',
};

export interface ProfilePreset {
  id: string;
  name: string;
  description: string;
  profile: WifeProfile;
}

export const PROFILE_PRESETS: ProfilePreset[] = [
  {
    id: 'tsundere-detail',
    name: '嘴硬心软 · 细节控型',
    description: '嘴上说没事，其实很在意你有没有察觉她的情绪和小细节',
    profile: {
      nickname: '老婆 / 宝宝',
      personality: '嘴硬心软，平时挺独立，但委屈时爱说反话（比如“没事”“随便你”），吃哄不吃讲道理。',
      minefields: '千万别在她生气时讲道理、翻旧账，也别回“哦”“好吧”“行”这种敷衍单字。',
      recentContext: '平时各自工作都忙，周末很期待一起吃顿好的或散步。',
      myStyle: '口语化、像真实微信打字，偶尔带点宠溺或自黑调侃，不要肉麻长篇大论，一两句短句最好。',
    },
  },
  {
    id: 'direct-attitude',
    name: '直爽急性子 · 要态度型',
    description: '有话直说，最看重第一时间给明确态度和具体行动方案',
    profile: {
      nickname: '媳妇 / 亲爱的',
      personality: '性格直爽急性子，讨厌模棱两可和画大饼，最看重你的态度是否真诚、回应是否及时。',
      minefields: '忌讳回避问题、找借口甩锅、或者答非所问，也忌讳阴阳怪气。',
      recentContext: '家里琐事较多时容易烦躁，需要有人主动分担和给明确时间点。',
      myStyle: '真诚干脆、不绕弯子，先认态度再说具体几点能到或怎么做，语气自然接地气。',
    },
  },
];

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota or private mode errors gracefully
  }
}

export function loadSettings(): AppSettings {
  const parsed = safeReadJson<Partial<AppSettings>>(STORAGE_KEYS.settings, {});
  const merged = {
    ...DEFAULT_SETTINGS,
    ...parsed,
  };
  // Migrate legacy DeepSeek V3 model names to V4 defaults seamlessly
  if (merged.chatModel === 'deepseek-chat') {
    merged.chatModel = 'deepseek-flash';
  }
  if (merged.reasonerModel === 'deepseek-reasoner') {
    merged.reasonerModel = 'deepseek-v4-pro';
  }
  return merged;
}

export function saveSettings(settings: AppSettings): void {
  safeWriteJson(STORAGE_KEYS.settings, settings);
}

export function loadProfile(): WifeProfile {
  const parsed = safeReadJson<Partial<WifeProfile>>(STORAGE_KEYS.profile, {});
  return {
    ...DEFAULT_PROFILE,
    ...parsed,
  };
}

export function saveProfile(profile: WifeProfile): void {
  safeWriteJson(STORAGE_KEYS.profile, profile);
}

export function loadTopics(): Topic[] {
  const parsed = safeReadJson<Topic[]>(STORAGE_KEYS.topics, []);
  if (!Array.isArray(parsed)) return [];
  // Normalize any interrupted streaming turn left from a closed tab
  return parsed.map((topic) => ({
    ...topic,
    turns: Array.isArray(topic.turns)
      ? topic.turns.map((turn) =>
          turn.status === 'streaming'
            ? {
                ...turn,
                status: 'error',
                errorMessage: turn.errorMessage || '上次生成未完成（页面被关闭或刷新）',
              }
            : turn
        )
      : [],
  }));
}

export function saveTopics(topics: Topic[]): void {
  safeWriteJson(STORAGE_KEYS.topics, topics);
}

export function hasConfiguredProfile(profile: WifeProfile): boolean {
  return Boolean(
    profile.nickname.trim() ||
      profile.personality.trim() ||
      profile.minefields.trim() ||
      profile.recentContext.trim() ||
      profile.myStyle.trim()
  );
}

export function exportBackup(
  settings: AppSettings,
  profile: WifeProfile,
  topics: Topic[],
  includeApiKey: boolean
): string {
  const settingsToExport: Partial<AppSettings> = {
    baseUrl: settings.baseUrl,
    chatModel: settings.chatModel,
    reasonerModel: settings.reasonerModel,
    defaultReasoning: settings.defaultReasoning,
    ...(includeApiKey ? { apiKey: settings.apiKey } : {}),
  };

  const payload: BackupData = {
    version: 1,
    exportedAt: new Date().toISOString(),
    includeApiKey,
    settings: settingsToExport,
    profile,
    topics,
  };

  return JSON.stringify(payload, null, 2);
}

export function parseAndValidateBackup(jsonString: string): BackupData {
  let raw: unknown;
  try {
    raw = JSON.parse(jsonString);
  } catch {
    throw new Error('备份文件不是合法的 JSON 格式，请检查文件内容。');
  }

  if (!raw || typeof raw !== 'object') {
    throw new Error('备份文件结构无效。');
  }

  const obj = raw as Record<string, unknown>;
  if (obj.version !== 1) {
    throw new Error('不支持的备份版本（仅支持 version: 1）。');
  }

  if (!obj.profile || typeof obj.profile !== 'object') {
    throw new Error('备份文件缺少专属档案（profile）字段。');
  }

  if (!Array.isArray(obj.topics)) {
    throw new Error('备份文件缺少话题记录（topics）字段。');
  }

  const rawProfile = obj.profile as Partial<WifeProfile>;
  const normalizedProfile: WifeProfile = {
    nickname: typeof rawProfile.nickname === 'string' ? rawProfile.nickname : '',
    personality: typeof rawProfile.personality === 'string' ? rawProfile.personality : '',
    minefields: typeof rawProfile.minefields === 'string' ? rawProfile.minefields : '',
    recentContext: typeof rawProfile.recentContext === 'string' ? rawProfile.recentContext : '',
    myStyle: typeof rawProfile.myStyle === 'string' ? rawProfile.myStyle : '',
  };

  const rawSettings = (obj.settings && typeof obj.settings === 'object' ? obj.settings : {}) as Partial<AppSettings>;
  const normalizedSettings: Partial<AppSettings> = {
    ...(typeof rawSettings.apiKey === 'string' ? { apiKey: rawSettings.apiKey } : {}),
    ...(typeof rawSettings.baseUrl === 'string' ? { baseUrl: rawSettings.baseUrl } : {}),
    ...(typeof rawSettings.chatModel === 'string' ? { chatModel: rawSettings.chatModel } : {}),
    ...(typeof rawSettings.reasonerModel === 'string' ? { reasonerModel: rawSettings.reasonerModel } : {}),
    ...(typeof rawSettings.defaultReasoning === 'boolean'
      ? { defaultReasoning: rawSettings.defaultReasoning }
      : {}),
  };

  return {
    version: 1,
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
    includeApiKey: Boolean(obj.includeApiKey),
    settings: normalizedSettings,
    profile: normalizedProfile,
    topics: obj.topics as Topic[],
  };
}

export function clearAllStorage(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEYS.settings);
    window.localStorage.removeItem(STORAGE_KEYS.profile);
    window.localStorage.removeItem(STORAGE_KEYS.topics);
  } catch {
    // Ignore storage errors
  }
}
