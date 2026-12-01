export type RiskLevel = 'safe' | 'mild' | 'warning' | 'danger';

export interface ReplyOption {
  id: string;
  style: string;
  content: string;
}

export interface AnalysisResult {
  riskLevel: RiskLevel;
  moodLabel: string;
  subtext: string;
  warnings: string[];
  replies: ReplyOption[];
  rawFallback?: string;
}

export interface Turn {
  id: string;
  wifeMessage: string;
  userIntent?: string;
  modelUsed: string;
  isReasoner: boolean;
  reasoning: string;
  rawContent: string;
  analysis: AnalysisResult;
  sentReply?: string;
  selectedReplyId?: string;
  status: 'streaming' | 'done' | 'error';
  errorMessage?: string;
  createdAt: number;
}

export interface Topic {
  id: string;
  title: string;
  turns: Turn[];
  createdAt: number;
  updatedAt: number;
}

export interface WifeProfile {
  nickname: string;
  personality: string;
  minefields: string;
  recentContext: string;
  myStyle: string;
}

export interface AppSettings {
  apiKey: string;
  baseUrl: string;
  chatModel: string;
  reasonerModel: string;
  defaultReasoning: boolean;
}

export interface BackupData {
  version: 1;
  exportedAt: string;
  includeApiKey: boolean;
  settings: Partial<AppSettings>;
  profile: WifeProfile;
  topics: Topic[];
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}
