import { describe, expect, it } from 'vitest';
import { parseVoiceTranscriptCommand } from '../public/voiceCommands.js';

describe('voice transcript command parser', () => {
  it('extracts analyze solution command while preserving spoken solution text', () => {
    const parsed = parseVoiceTranscriptCommand(
      'I initialize low to zero and high to n minus one and check mid each step analyze solution'
    );
    expect(parsed.command).toBe('analyze_solution');
    expect(parsed.cleanedText).toBe(
      'I initialize low to zero and high to n minus one and check mid each step'
    );
  });

  it('supports British spelling and standalone analyze my solution commands', () => {
    const parsed = parseVoiceTranscriptCommand('please analyse my solution.');
    expect(parsed.command).toBe('analyze_solution');
    expect(parsed.cleanedText).toBe('');
  });

  it('handles send, clear, stop, and normal dictation without commands', () => {
    expect(parseVoiceTranscriptCommand('explain quicksort send message')).toEqual({
      command: 'send',
      cleanedText: 'explain quicksort',
    });
    expect(parseVoiceTranscriptCommand('clear input')).toEqual({
      command: 'clear_input',
      cleanedText: '',
    });
    expect(parseVoiceTranscriptCommand('clear chat')).toEqual({
      command: 'clear_chat',
      cleanedText: '',
    });
    expect(parseVoiceTranscriptCommand('stop listening')).toEqual({
      command: 'stop',
      cleanedText: '',
    });
    expect(parseVoiceTranscriptCommand('binary search runs in log n time')).toEqual({
      command: null,
      cleanedText: 'binary search runs in log n time',
    });
  });
});
