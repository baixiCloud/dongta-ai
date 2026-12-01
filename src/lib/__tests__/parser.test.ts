import { describe, expect, it } from 'vitest';
import { parseStreamingAnalysis } from '../parser';

describe('parseStreamingAnalysis', () => {
  it('parses a complete structured DeepSeek response', () => {
    const raw = `
<<<RISK>>>warning<<<END>>>
<<<MOOD>>>表面平静实则有点委屈<<<END>>>
<<<SUBTEXT>>>她嘴上说随便你，其实心里希望你主动留下来陪她，或者至少先哄她一句。<<<END>>>
<<<WARNING>>>
- 千万别回“那我真去了啊”（会显得完全没get到她的失落）
- 别讲道理说“之前不是说好了吗”（情绪上头时不吃道理）
<<<END>>>
<<<REPLY|暖心安抚>>>我不去了，今晚在家陪你，想吃啥我点或者我来做。<<<END>>>
<<<REPLY|幽默破冰>>>哪敢真去啊，家里领导发“随便”两个字我腿都软了，今晚乖乖留下来陪你。<<<END>>>
<<<REPLY|真诚直球>>>听你这么说感觉你有点不开心，那局我推了，还是陪你比较重要。<<<END>>>
<<<REPLY|撒娇服软>>>老婆别说气话嘛，你要不想我去我就不去了，抱抱。<<<END>>>
`;

    const result = parseStreamingAnalysis(raw);
    expect(result.riskLevel).toBe('warning');
    expect(result.moodLabel).toBe('表面平静实则有点委屈');
    expect(result.subtext).toContain('主动留下来陪她');
    expect(result.warnings).toHaveLength(2);
    expect(result.warnings[0]).toContain('千万别回');
    expect(result.replies).toHaveLength(4);
    expect(result.replies[0]).toEqual({
      id: 'reply-0',
      style: '暖心安抚',
      content: '我不去了，今晚在家陪你，想吃啥我点或者我来做。',
    });
    expect(result.replies[3].style).toBe('撒娇服软');
    expect(result.rawFallback).toBeUndefined();
  });

  it('supports incremental streaming with unclosed tags', () => {
    const chunk1 = '<<<RISK>>>danger<<<END>>>\n<<<MOOD>>>正在生气中<<<END>>>\n<<<SUBTEXT>>>她很在意刚才';
    const partial1 = parseStreamingAnalysis(chunk1);
    expect(partial1.riskLevel).toBe('danger');
    expect(partial1.moodLabel).toBe('正在生气中');
    expect(partial1.subtext).toBe('她很在意刚才');
    expect(partial1.replies).toHaveLength(0);

    const chunk2 = `${chunk1}你没及时回消息<<<END>>>\n<<<REPLY|真诚直球>>>刚才在开会没看手机，我的错，`;
    const partial2 = parseStreamingAnalysis(chunk2);
    expect(partial2.subtext).toBe('她很在意刚才你没及时回消息');
    expect(partial2.replies).toHaveLength(1);
    expect(partial2.replies[0]).toEqual({
      id: 'reply-0',
      style: '真诚直球',
      content: '刚才在开会没看手机，我的错，',
    });
  });

  it('normalizes Chinese risk keywords and falls back on untagged text', () => {
    const chineseRisk = parseStreamingAnalysis('<<<RISK>>>高危雷区<<<END>>>\n<<<MOOD>>>炸毛边缘<<<END>>>');
    expect(chineseRisk.riskLevel).toBe('danger');

    const mildRisk = parseStreamingAnalysis('<<<RISK>>>轻微试探<<<END>>>');
    expect(mildRisk.riskLevel).toBe('mild');

    const untagged = parseStreamingAnalysis('这是一段没有标签的普通文本输出');
    expect(untagged.rawFallback).toBe('这是一段没有标签的普通文本输出');
    expect(untagged.replies).toHaveLength(0);
  });
});
