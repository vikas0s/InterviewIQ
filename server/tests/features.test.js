import { describe, it, expect } from 'vitest';
import {
  createInterviewSchema,
  runCodeSchema,
  submitCodeSchema,
  followUpReplySchema,
} from '../src/validators/interview.validator.js';
import { LANGUAGE_MAP } from '../src/services/codeExecution.service.js';

describe('Company-Specific & Coding Interview Validators', () => {
  it('validates company, role, experienceLevel, interviewRound, and preferredLanguage', () => {
    const valid = createInterviewSchema.safeParse({
      company: 'JPMorgan Chase',
      role: 'Java Developer',
      experienceLevel: '1-3',
      interviewType: 'coding',
      interviewRound: 'coding_round',
      preferredLanguage: 'java',
      difficulty: 'medium',
      questionCount: 5,
      durationMinutes: 45,
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.company).toBe('JPMorgan Chase');
      expect(valid.data.interviewRound).toBe('coding_round');
      expect(valid.data.preferredLanguage).toBe('java');
    }
  });

  it('preserves backwards compatibility with legacy experience and difficulty values', () => {
    const legacy = createInterviewSchema.safeParse({
      role: 'Frontend Developer',
      experienceLevel: '0-2',
      interviewType: 'technical',
      difficulty: 'intermediate',
    });
    expect(legacy.success).toBe(true);
    if (legacy.success) {
      expect(legacy.data.company).toBe('General');
      expect(legacy.data.interviewRound).toBe('general');
    }
  });

  it('validates runCodeSchema, submitCodeSchema, and followUpReplySchema', () => {
    expect(
      runCodeSchema.safeParse({
        questionId: 'q1',
        language: 'python',
        code: 'print(1)',
        customInput: '5',
      }).success
    ).toBe(true);

    expect(
      runCodeSchema.safeParse({
        questionId: 'q1',
        language: 'ruby', // unsupported
        code: 'puts 1',
      }).success
    ).toBe(false);

    expect(
      submitCodeSchema.safeParse({
        questionId: 'q1',
        language: 'cpp',
        code: '#include <iostream>\nint main(){return 0;}',
        timeSpentSeconds: 120,
      }).success
    ).toBe(true);

    expect(
      followUpReplySchema.safeParse({
        questionId: 'q1',
        followUpQuestion: 'What is the time complexity?',
        userReply: 'O(n) using a hash map.',
      }).success
    ).toBe(true);
  });

  it('supports all 5 required programming languages in Judge0 LANGUAGE_MAP', () => {
    expect(Object.keys(LANGUAGE_MAP)).toEqual(['java', 'python', 'cpp', 'javascript', 'c']);
    expect(LANGUAGE_MAP.java.id).toBe(91);
    expect(LANGUAGE_MAP.python.id).toBe(100);
    expect(LANGUAGE_MAP.cpp.id).toBe(105);
    expect(LANGUAGE_MAP.javascript.id).toBe(102);
    expect(LANGUAGE_MAP.c.id).toBe(103);
  });
});

