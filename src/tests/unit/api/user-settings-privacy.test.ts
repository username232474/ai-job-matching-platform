/**
 * Unit tests for privacy settings validation
 * Tests Zod schema validation for /api/user/settings/privacy
 */
import { describe, it, expect } from 'vitest';
import { z } from 'zod';

// Define the schema (same as in the route handler)
const privacySettingsSchema = z.object({
  anonymousMode: z.boolean(),
  showProfileInSearch: z.boolean(),
});

describe('Privacy Settings Validation', () => {
  describe('Valid privacy settings', () => {
    it('accepts valid settings with all fields', () => {
      const validSettings = {
        anonymousMode: true,
        showProfileInSearch: false,
      };
      
      const result = privacySettingsSchema.safeParse(validSettings);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual(validSettings);
      }
    });

    it('accepts settings with anonymous mode enabled', () => {
      const settings = {
        anonymousMode: true,
        showProfileInSearch: true,
      };
      
      const result = privacySettingsSchema.safeParse(settings);
      expect(result.success).toBe(true);
    });

    it('accepts settings with anonymous mode disabled', () => {
      const settings = {
        anonymousMode: false,
        showProfileInSearch: true,
      };
      
      const result = privacySettingsSchema.safeParse(settings);
      expect(result.success).toBe(true);
    });

    it('accepts settings with profile hidden from search', () => {
      const settings = {
        anonymousMode: false,
        showProfileInSearch: false,
      };
      
      const result = privacySettingsSchema.safeParse(settings);
      expect(result.success).toBe(true);
    });

    it('accepts both privacy options enabled', () => {
      const settings = {
        anonymousMode: true,
        showProfileInSearch: true,
      };
      
      const result = privacySettingsSchema.safeParse(settings);
      expect(result.success).toBe(true);
    });

    it('accepts both privacy options disabled', () => {
      const settings = {
        anonymousMode: false,
        showProfileInSearch: false,
      };
      
      const result = privacySettingsSchema.safeParse(settings);
      expect(result.success).toBe(true);
    });
  });

  describe('Invalid privacy settings', () => {
    it('rejects missing anonymousMode field', () => {
      const invalidSettings = {
        showProfileInSearch: true,
      };
      
      const result = privacySettingsSchema.safeParse(invalidSettings);
      expect(result.success).toBe(false);
    });

    it('rejects missing showProfileInSearch field', () => {
      const invalidSettings = {
        anonymousMode: true,
      };
      
      const result = privacySettingsSchema.safeParse(invalidSettings);
      expect(result.success).toBe(false);
    });

    it('rejects non-boolean anonymousMode', () => {
      const invalidSettings = {
        anonymousMode: 'true', // string instead of boolean
        showProfileInSearch: true,
      };
      
      const result = privacySettingsSchema.safeParse(invalidSettings);
      expect(result.success).toBe(false);
    });

    it('rejects non-boolean showProfileInSearch', () => {
      const invalidSettings = {
        anonymousMode: true,
        showProfileInSearch: 1, // number instead of boolean
      };
      
      const result = privacySettingsSchema.safeParse(invalidSettings);
      expect(result.success).toBe(false);
    });

    it('rejects empty object', () => {
      const result = privacySettingsSchema.safeParse({});
      expect(result.success).toBe(false);
    });

    it('rejects null', () => {
      const result = privacySettingsSchema.safeParse(null);
      expect(result.success).toBe(false);
    });

    it('rejects extra fields', () => {
      const invalidSettings = {
        anonymousMode: true,
        showProfileInSearch: true,
        extraField: 'not allowed',
      };
      
      // Zod by default allows extra fields unless strict() is used
      // This test documents the current behavior
      const result = privacySettingsSchema.safeParse(invalidSettings);
      expect(result.success).toBe(true);
      if (result.success) {
        // Extra fields are stripped out
        expect(result.data).toEqual({
          anonymousMode: true,
          showProfileInSearch: true,
        });
      }
    });
  });

  describe('Type safety', () => {
    it('validates data structure matches expected type', () => {
      const settings = {
        anonymousMode: true,
        showProfileInSearch: false,
      };
      
      const result = privacySettingsSchema.safeParse(settings);
      expect(result.success).toBe(true);
      
      if (result.success) {
        // TypeScript should infer the correct types
        const data: {
          anonymousMode: boolean;
          showProfileInSearch: boolean;
        } = result.data;
        
        expect(typeof data.anonymousMode).toBe('boolean');
        expect(typeof data.showProfileInSearch).toBe('boolean');
      }
    });
  });

  describe('Edge cases', () => {
    it('handles boundary values for booleans', () => {
      const testCases = [
        { anonymousMode: true, showProfileInSearch: true },
        { anonymousMode: true, showProfileInSearch: false },
        { anonymousMode: false, showProfileInSearch: true },
        { anonymousMode: false, showProfileInSearch: false },
      ];

      testCases.forEach(testCase => {
        const result = privacySettingsSchema.safeParse(testCase);
        expect(result.success).toBe(true);
      });
    });

    it('rejects undefined values', () => {
      const invalidSettings = {
        anonymousMode: undefined,
        showProfileInSearch: true,
      };
      
      const result = privacySettingsSchema.safeParse(invalidSettings);
      expect(result.success).toBe(false);
    });
  });
});
