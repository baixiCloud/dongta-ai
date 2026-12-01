import type { AnalysisResult, ReplyOption, RiskLevel } from '../types';

export function createEmptyAnalysis(): AnalysisResult {
  return {
    riskLevel: 'safe',
    moodLabel: '',
    subtext: '',
    warnings: [],
    replies: [],
  };
}

function normalizeRiskLevel(raw: string): RiskLevel {
  const val = raw.trim().toLowerCase();
  if (val === 'safe' || val.includes('安全') || val.includes('开心') || val.includes('正常')) {
    return 'safe';
  }
  if (val === 'mild' || val.includes('轻微') || val.includes('试探') || val.includes('撒娇')) {
    return 'mild';
  }
  if (val === 'warning' || val.includes('升温') || val.includes('重视') || val.includes('生气') || val.includes('委屈')) {
    return 'warning';
  }
  if (val === 'danger' || val.includes('高危') || val.includes('危险') || val.includes('雷区') || val.includes('警报')) {
    return 'danger';
  }
  return 'safe';
}

function parseWarningsList(raw: string): string[] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:[-*•]+|\d+[.)、])\s*/, '').trim())
    .filter((line) => line.length > 0);
}

/**
 * Extracts content for a single tag like <<<SUBTEXT>>>...<<<END>>>,
 * supporting incomplete streaming text where <<<END>>> has not arrived yet.
 */
function extractTagBlock(text: string, tagName: string): string | null {
  const startMarker = `<<<${tagName}>>>`;
  const startIdx = text.indexOf(startMarker);
  if (startIdx === -1) return null;

  const contentStart = startIdx + startMarker.length;
  const remaining = text.slice(contentStart);

  const endIdx = remaining.indexOf('<<<END>>>');
  const nextTagIdx = remaining.indexOf('<<<');

  let sliceEnd = remaining.length;
  if (endIdx !== -1) {
    sliceEnd = endIdx;
  } else if (nextTagIdx !== -1) {
    sliceEnd = nextTagIdx;
  }

  return remaining.slice(0, sliceEnd).trim();
}

function extractReplyBlocks(text: string): ReplyOption[] {
  const replies: ReplyOption[] = [];
  const replyStartRegex = /<<<REPLY\|([^>\r\n]+)>>>/g;
  let match: RegExpExecArray | null;

  while ((match = replyStartRegex.exec(text)) !== null) {
    const style = match[1].trim();
    const contentStart = match.index + match[0].length;
    const remaining = text.slice(contentStart);

    const endIdx = remaining.indexOf('<<<END>>>');
    const nextTagIdx = remaining.indexOf('<<<');

    let sliceEnd = remaining.length;
    if (endIdx !== -1) {
      sliceEnd = endIdx;
    } else if (nextTagIdx !== -1) {
      sliceEnd = nextTagIdx;
    }

    const content = remaining.slice(0, sliceEnd).trim();
    replies.push({
      id: `reply-${replies.length}`,
      style,
      content,
    });
  }

  return replies;
}

export function parseStreamingAnalysis(rawText: string): AnalysisResult {
  const riskRaw = extractTagBlock(rawText, 'RISK');
  const moodRaw = extractTagBlock(rawText, 'MOOD');
  const subtextRaw = extractTagBlock(rawText, 'SUBTEXT');
  const warningRaw = extractTagBlock(rawText, 'WARNING');
  const replies = extractReplyBlocks(rawText);

  const hasAnyTag =
    riskRaw !== null ||
    moodRaw !== null ||
    subtextRaw !== null ||
    warningRaw !== null ||
    replies.length > 0;

  return {
    riskLevel: riskRaw ? normalizeRiskLevel(riskRaw) : 'safe',
    moodLabel: moodRaw ?? '',
    subtext: subtextRaw ?? '',
    warnings: warningRaw ? parseWarningsList(warningRaw) : [],
    replies,
    rawFallback: !hasAnyTag && rawText.trim() ? rawText.trim() : undefined,
  };
}
