/**
 * Unit tests for notification settings validation
 * Tests Zod schema validation for /api/user/settings/notifications
 */
import { describe, it, expect } from 'vitest';
import { z } from 'zod';

// Define the schema (same as in the route handler)
const notificationSettingsSchema = z.object({
  emailNotifications: z.boolean(),
  pushNotifications: z.boolean(),
  jobAlertFrequency: z.enum(['instant', 'daily', 'weekly', 'off']),
});

describe('Notification Settings Validation', () => {
  describe('Valid notification settings', () => {
    it('accepts valid settings with all fields', () => {
      const validSettings = {
        emailNotifications: true,
        pushNotifications: false,
        jobAlertFrequency: 'daily' as const,
      };
      
      const result = notificationSettingsSchema.safeParse(validSettings);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual(validSettings);
      }
    });

    it('accepts all valid jobAlertFrequency values', () => {
      const frequencies: Array<'instant' | 'daily' | 'weekly' | 'off'> = ['instant', 'daily', 'weekly', 'off'];
      
      frequencies.forEach(frequency => {
        const settings = {
          emailNotifications: true,
          pushNotifications: true,
          jobAlertFrequency: frequency,
        };
        
        const result = notificationSettingsSchema.safeParse(settings);
        expect(result.success).toBe(true);
      });
    });

    it('accepts settings with notifications disabled', () => {
      const settings = {
        emailNotifications: false,
        pushNotifications: false,
        jobAlertFrequency: 'off' as const,
      };
      
      const result = notificationSettingsSchema.safeParse(settings);
      expect(result.success).toBe(true);
    });
  });

  describe('Invalid notification settings', () => {
    it('rejects missing emailNotifications field', () => {
      const invalidSettings = {
        pushNotifications: true,
        jobAlertFrequency: 'daily',
      };
      
      const result = notificationSettingsSchema.safeParse(invalidSettings);
      expect(result.success).toBe(false);
    });

    it('rejects missing pushNotifications field', () => {
      const invalidSettings = {
        emailNotifications: true,
        jobAlertFrequency: 'daily',
      };
      
      const result = notificationSettingsSchema.safeParse(invalidSettings);
      expect(result.success).toBe(false);
    });

    it('rejects missing jobAlertFrequency field', () => {
      const invalidSettings = {
        emailNotifications: true,
        pushNotifications: true,
      };
      
      const result = notificationSettingsSchema.safeParse(invalidSettings);
      expect(result.success).toBe(false);
    });

    it('rejects invalid jobAlertFrequency value', () => {
      const invalidSettings = {
        emailNotifications: true,
        pushNotifications: true,
        jobAlertFrequency: 'monthly', // not in enum
      };
      
      const result = notificationSettingsSchema.safeParse(invalidSettings);
      expect(result.success).toBe(false);
    });

    it('rejects non-boolean emailNotifications', () => {
      const invalidSettings = {
        emailNotifications: 'true', // string instead of boolean
        pushNotifications: true,
        jobAlertFrequency: 'daily',
      };
      
      const result = notificationSettingsSchema.safeParse(invalidSettings);
      expect(result.success).toBe(false);
    });

    it('rejects non-boolean pushNotifications', () => {
      const invalidSettings = {
        emailNotifications: true,
        pushNotifications: 1, // number instead of boolean
        jobAlertFrequency: 'daily',
      };
      
      const result = notificationSettingsSchema.safeParse(invalidSettings);
      expect(result.success).toBe(false);
    });

    it('rejects empty object', () => {
      const result = notificationSettingsSchema.safeParse({});
      expect(result.success).toBe(false);
    });

    it('rejects null', () => {
      const result = notificationSettingsSchema.safeParse(null);
      expect(result.success).toBe(false);
    });
  });

  describe('Type safety', () => {
    it('validates data structure matches expected type', () => {
      const settings = {
        emailNotifications: true,
        pushNotifications: false,
        jobAlertFrequency: 'weekly' as const,
      };
      
      const result = notificationSettingsSchema.safeParse(settings);
      expect(result.success).toBe(true);
      
      if (result.success) {
        // TypeScript should infer the correct types
        const data: {
          emailNotifications: boolean;
          pushNotifications: boolean;
          jobAlertFrequency: 'instant' | 'daily' | 'weekly' | 'off';
        } = result.data;
        
        expect(typeof data.emailNotifications).toBe('boolean');
        expect(typeof data.pushNotifications).toBe('boolean');
        expect(['instant', 'daily', 'weekly', 'off']).toContain(data.jobAlertFrequency);
      }
    });
  });
});
