import { describe, it, expect } from 'vitest';
import { isGmailAddress } from '../src/config/firebaseAdmin.js';
import { registerSchema, firebaseAuthSchema } from '../src/validators/auth.validator.js';

describe('Gmail Verification & Auth Validator', () => {
  it('correctly validates Gmail addresses', () => {
    expect(isGmailAddress('user@gmail.com')).toBe(true);
    expect(isGmailAddress('USER.NAME+tag@GMAIL.COM')).toBe(true);
    expect(isGmailAddress('user@googlemail.com')).toBe(true);

    expect(isGmailAddress('user@yahoo.com')).toBe(false);
    expect(isGmailAddress('user@outlook.com')).toBe(false);
    expect(isGmailAddress('user@company.org')).toBe(false);
    expect(isGmailAddress('')).toBe(false);
    expect(isGmailAddress(null)).toBe(false);
  });

  it('registerSchema rejects non-Gmail addresses', () => {
    const validData = {
      name: 'Alex Developer',
      email: 'alex@gmail.com',
      password: 'Password123!',
    };
    expect(registerSchema.safeParse(validData).success).toBe(true);

    const invalidData = {
      name: 'Alex Developer',
      email: 'alex@yahoo.com',
      password: 'Password123!',
    };
    const result = registerSchema.safeParse(invalidData);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toContain('Only Gmail accounts');
    }
  });

  it('firebaseAuthSchema validates presence of idToken', () => {
    expect(firebaseAuthSchema.safeParse({ idToken: 'valid-token-123' }).success).toBe(true);
    expect(firebaseAuthSchema.safeParse({ idToken: '' }).success).toBe(false);
    expect(firebaseAuthSchema.safeParse({}).success).toBe(false);
  });
});

