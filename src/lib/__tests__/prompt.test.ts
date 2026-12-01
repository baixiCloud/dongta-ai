import { describe, expect, it } from 'vitest';
import { buildMessages, buildSystemPrompt } from '../prompt';
import type { Turn, WifeProfile } from '../../types';

const sampleProfile: WifeProfile = {
  nickname: '宝子',
  personality: '嘴硬心软',
  minefields: '讨厌回单字哦',
  recentContext: '刚加班一周',
  myStyle: '口语短句',
};

function makeTurn(overrides: Partial<Turn>): Turn {
  return {
    id: 't1',
    wifeMessage: '你什么时候回来？',
    modelUsed: 'deepseek-flash',
    isReasoner: false,
    reasoning: '这里是内部推理过程，不应该发给下一轮',
    rawContent: '',
    analysis: {
      riskLevel: 'mild',
      moodLabel: '想你早点回家',
      subtext: '在等你吃饭',
      warnings: [],
      replies: [],
    },
    status: 'done',
    createdAt: 1000,
    ...overrides,
  };
}

describe('prompt builder', () => {
  it('injects profile details and anti-AI rules into system prompt', () => {
    const sys = buildSystemPrompt(sampleProfile);
    expect(sys).toContain('宝子');
    expect(sys).toContain('嘴硬心软');
    expect(sys).toContain('讨厌回单字哦');
    expect(sys).toContain('口语短句');
    expect(sys).toContain('去“AI 味”铁律');
    expect(sys).toContain('<<<RISK>>>');
  });

  it('builds strictly alternating user/assistant messages with sentReply context and skips excluded turn', () => {
    const turns: Turn[] = [
      makeTurn({
        id: 't1',
        wifeMessage: '晚上还回来吃饭吗',
        sentReply: '回来，大概七点半到家',
      }),
      makeTurn({
        id: 't2',
        wifeMessage: '行，那我等你',
        sentReply: undefined,
      }),
      makeTurn({
        id: 't3',
        wifeMessage: '路上小心点',
        status: 'error',
      }),
    ];

    const msgs = buildMessages(
      turns,
      '刚临时被领导拉去改方案，可能晚半小时',
      '真实情况是真得晚半小时',
      sampleProfile,
      't2'
    );

    // system + t1(user) + t1(assistant) + current(user)
    expect(msgs).toHaveLength(4);
    expect(msgs.map((m) => m.role)).toEqual(['system', 'user', 'assistant', 'user']);

    // Prior sentReply is included, reasoning_content is not
    expect(msgs[2].content).toContain('回来，大概七点半到家');
    expect(JSON.stringify(msgs)).not.toContain('不应该发给下一轮');

    // Excluded turn t2 and errored turn t3 are omitted
    expect(msgs.some((m) => m.content.includes('那我等你'))).toBe(false);
    expect(msgs.some((m) => m.content.includes('路上小心点'))).toBe(false);

    // Current message + userIntent are present
    expect(msgs[3].content).toContain('刚临时被领导拉去改方案');
    expect(msgs[3].content).toContain('真实情况是真得晚半小时');
  });
});
