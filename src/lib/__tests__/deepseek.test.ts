import { describe, expect, it } from 'vitest';
import { resolveEndpoint } from '../deepseek';
import { DEFAULT_SETTINGS, loadSettings } from '../storage';

describe('deepseek & settings v4 migration', () => {
  it('resolves DeepSeek chat completions endpoint cleanly', () => {
    expect(resolveEndpoint('https://api.deepseek.com')).toBe(
      'https://api.deepseek.com/chat/completions'
    );
    expect(resolveEndpoint('https://api.deepseek.com/')).toBe(
      'https://api.deepseek.com/chat/completions'
    );
    expect(resolveEndpoint('https://proxy.example.com/v1/chat/completions')).toBe(
      'https://proxy.example.com/v1/chat/completions'
    );
  });

  it('defaults to V4 models and migrates legacy V3 model names', () => {
    expect(DEFAULT_SETTINGS.chatModel).toBe('deepseek-flash');
    expect(DEFAULT_SETTINGS.reasonerModel).toBe('deepseek-v4-pro');

    const storageMap = new Map<string, string>();
    storageMap.set(
      'dongta_settings_v1',
      JSON.stringify({
        chatModel: 'deepseek-chat',
        reasonerModel: 'deepseek-reasoner',
      })
    );

    const originalWindow = globalThis.window;
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: {
        localStorage: {
          getItem: (k: string) => storageMap.get(k) ?? null,
          setItem: (k: string, v: string) => storageMap.set(k, v),
          removeItem: (k: string) => storageMap.delete(k),
        },
      },
    });

    try {
      const migrated = loadSettings();
      expect(migrated.chatModel).toBe('deepseek-flash');
      expect(migrated.reasonerModel).toBe('deepseek-v4-pro');
    } finally {
      Object.defineProperty(globalThis, 'window', {
        configurable: true,
        value: originalWindow,
      });
    }
  });
});
