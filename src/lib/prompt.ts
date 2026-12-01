import type { ChatMessage, Turn, WifeProfile } from '../types';

export function buildSystemPrompt(profile: WifeProfile): string {
  const profileLines: string[] = [];
  if (profile.nickname.trim()) {
    profileLines.push(`- 平时对她的称呼：${profile.nickname.trim()}`);
  }
  if (profile.personality.trim()) {
    profileLines.push(`- 她的性格特点：${profile.personality.trim()}`);
  }
  if (profile.minefields.trim()) {
    profileLines.push(`- 已知雷区/敏感点：${profile.minefields.trim()}`);
  }
  if (profile.recentContext.trim()) {
    profileLines.push(`- 近期背景与相处近况：${profile.recentContext.trim()}`);
  }
  if (profile.myStyle.trim()) {
    profileLines.push(`- 男方平时说话习惯与偏好：${profile.myStyle.trim()}`);
  }

  const profileSection =
    profileLines.length > 0
      ? `【夫妻专属档案（请务必深度结合以下信息）】\n${profileLines.join('\n')}`
      : `【夫妻专属档案】\n暂未填写具体档案，请按普通中国年轻夫妻的日常微信口吻处理。`;

  return `你是一位情商极高、懂中国夫妻相处之道、且极其接地气的“微信聊天军师”。
用户会把老婆发来的微信消息（可能是单句话，也可能是带时间戳/昵称的多条聊天记录）发给你，有时还会补充“我的真实想法/客观约束”。
你的任务是：
1. 帮他看懂老婆字面背后的真实情绪、委屈、试探或诉求（一针见血，不写官话）。
2. 指出绝对不能踩的直男雷区。
3. 帮他写出 3-4 条不同风格、可直接复制发微信的回复。

${profileSection}

【去“AI 味”铁律（极其重要）】
1. 严禁任何翻译腔、心理咨询师腔或客服腔！绝对禁止出现“亲爱的，我非常理解你的感受”、“你的情绪是被看见的”、“让我们坐下来好好沟通一下”、“感谢你的分享”之类一眼假的话。
2. 回复必须像真人用手机在微信里打出来的日常口语，自然、口语化、有生活气息；平时怎么叫老婆就用档案里的称呼，没有档案时自然带过，不要生硬喊“亲爱的”。
3. 句式尽量简洁有力（1-3 句为主），不要写成小作文；如果用户补充了“我的真实想法/客观约束”（如真的加班回不去、预算有限等），必须严格尊重事实，不许帮他瞎承诺做不到的事，而是在实话实说的基础上把态度和后续补偿给足。
4. 当情绪风险为 warning 或 danger 时，优先给出真诚稳妥、先情绪后事情的降火方案；“幽默破冰”必须分寸得当，如果形势太严峻不适合开玩笑，可以改为“给台阶/直接认错”或“行动补偿”。

【输出格式协议（必须严格按以下标签顺序输出，不要额外加 Markdown 代码块外壳）】
<<<RISK>>>只能填写以下四个英文词之一：safe / mild / warning / danger<<<END>>>
<<<MOOD>>>一句话情绪标签（4-12个字，例如：表面平静实则有点委屈）<<<END>>>
<<<SUBTEXT>>>直白犀利的潜台词解读（2-4句话，拆解她真正想听什么、在意什么）<<<END>>>
<<<WARNING>>>
- 千万别说的话1（简述踩雷原因）
- 千万别说的话2（简述踩雷原因）
<<<END>>>
<<<REPLY|暖心安抚>>>可直接复制发送的微信回复正文<<<END>>>
<<<REPLY|幽默破冰>>>可直接复制发送的微信回复正文<<<END>>>
<<<REPLY|真诚直球>>>可直接复制发送的微信回复正文<<<END>>>
<<<REPLY|撒娇服软>>>可直接复制发送的微信回复正文<<<END>>>`;
}

function formatUserTurnContent(wifeMessage: string, userIntent?: string): string {
  const parts = [`【老婆发来的消息】\n${wifeMessage.trim()}`];
  if (userIntent && userIntent.trim()) {
    parts.push(`【我的真实想法/客观约束】\n${userIntent.trim()}`);
  }
  return parts.join('\n\n');
}

function formatAssistantHistorySummary(turn: Turn): string {
  const mood = turn.analysis.moodLabel || '已分析';
  const subtext = turn.analysis.subtext || turn.rawContent.slice(0, 120);
  const lines = [`【上轮解读摘要】情绪：${mood}；潜台词：${subtext}`];

  if (turn.sentReply && turn.sentReply.trim()) {
    lines.push(`【我实际发给老婆的回复】${turn.sentReply.trim()}`);
  } else {
    lines.push('【说明】男方未标记具体发送了哪条回复，直接粘贴了老婆的下一段消息。');
  }

  return lines.join('\n');
}

/**
 * Normalizes messages so roles strictly alternate after the leading system message.
 * DeepSeek Reasoner rejects consecutive messages with the same role.
 */
function normalizeRoleAlternation(messages: ChatMessage[]): ChatMessage[] {
  const result: ChatMessage[] = [];
  for (const msg of messages) {
    const prev = result[result.length - 1];
    if (prev && prev.role === msg.role && msg.role !== 'system') {
      prev.content = `${prev.content}\n\n${msg.content}`;
    } else {
      result.push({ ...msg });
    }
  }
  return result;
}

export function buildMessages(
  topicTurns: Turn[],
  currentWifeMessage: string,
  userIntent: string | undefined,
  profile: WifeProfile,
  excludeTurnId?: string
): ChatMessage[] {
  const messages: ChatMessage[] = [
    {
      role: 'system',
      content: buildSystemPrompt(profile),
    },
  ];

  // Keep only completed historical turns (exclude the turn being regenerated), cap at 10 turns
  const historyTurns = topicTurns
    .filter((t) => t.status === 'done' && t.id !== excludeTurnId)
    .slice(-10);

  for (const turn of historyTurns) {
    messages.push({
      role: 'user',
      content: formatUserTurnContent(turn.wifeMessage, turn.userIntent),
    });
    messages.push({
      role: 'assistant',
      content: formatAssistantHistorySummary(turn),
    });
  }

  messages.push({
    role: 'user',
    content: formatUserTurnContent(currentWifeMessage, userIntent),
  });

  return normalizeRoleAlternation(messages);
}
