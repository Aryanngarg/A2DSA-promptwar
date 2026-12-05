import { describe, expect, it } from 'vitest';
import { runGeneralChat } from '../lib/chatService.js';
import chatFn from '../netlify/functions/chat.js';

function createMockClient(replyText = 'Here is a clear explanation.') {
  const calls = [];
  return {
    calls,
    models: {
      async generateContent(args) {
        calls.push(args);
        return { text: replyText };
      },
    },
  };
}

describe('general AI chat service and endpoint', () => {
  it('handles general chat turns and forwards conversation history', async () => {
    const client = createMockClient('Use a hash map for O(n) lookup.');
    const res = await runGeneralChat(
      {
        message: 'How can I optimize two-sum?',
        history: [
          { role: 'user', text: 'Hi' },
          { role: 'assistant', text: 'Hello! How can I help?' },
        ],
        mode: 'chat',
      },
      { client, model: 'gemini-3.5-flash-lite' }
    );

    expect(res.reply).toBe('Use a hash map for O(n) lookup.');
    expect(res.mode).toBe('chat');
    expect(client.calls).toHaveLength(1);
    expect(client.calls[0].contents).toHaveLength(3);
    expect(client.calls[0].contents[2].parts[0].text).toBe('How can I optimize two-sum?');
  });

  it('uses solution-analysis system prompt and prefix in analyze_solution mode', async () => {
    const client = createMockClient('Correctness: Works for non-empty strings. O(n) time.');
    const res = await runGeneralChat(
      {
        message: 'def rev(s): return s[::-1]',
        mode: 'analyze_solution',
      },
      { client, model: 'gemini-3.5-flash-lite' }
    );

    expect(res.mode).toBe('analyze_solution');
    expect(client.calls[0].config.systemInstruction).toContain('Solution Analyzer');
    expect(client.calls[0].contents[0].parts[0].text).toContain('Analyze this solution:');
  });

  it('validates empty input and exposes Netlify POST /api/chat validation', async () => {
    await expect(
      runGeneralChat({ message: '   ' }, { client: createMockClient() })
    ).rejects.toThrow(/enter or speak a message/i);

    const getRes = await chatFn(new Request('https://example.netlify.app/api/chat'));
    expect(getRes.status).toBe(405);

    const badJsonRes = await chatFn(
      new Request('https://example.netlify.app/api/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{bad',
      }),
      { ip: '203.0.113.70' }
    );
    expect(badJsonRes.status).toBe(400);
    expect((await badJsonRes.json()).code).toBe('BAD_JSON');

    const emptyRes = await chatFn(
      new Request('https://example.netlify.app/api/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ message: '' }),
      }),
      { ip: '203.0.113.71' }
    );
    expect(emptyRes.status).toBe(400);
    expect((await emptyRes.json()).code).toBe('EMPTY_MESSAGE');
  });
});
