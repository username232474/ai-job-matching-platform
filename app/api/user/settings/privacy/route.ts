import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@backend/lib/auth/get-user';
import { sql } from '@backend/lib/db/client';
import { newId } from '@backend/lib/db/ids';
import { z } from 'zod';

// Validation schema for privacy settings
const privacySettingsSchema = z.object({
  anonymousMode: z.boolean(),
  showProfileInSearch: z.boolean(),
});

/**
 * GET /api/user/settings/privacy
 * Fetch user's privacy settings from the database
 * Combines data from user_settings table and job_seeker_profiles.isAnonymous
 */
export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Fetch privacy settings from user_settings table
    const settingsRows = await sql`
      SELECT setting_value
      FROM user_settings
      WHERE user_id = ${user.id} AND setting_key = 'privacy'
      LIMIT 1
    `;

    // Fetch isAnonymous from job_seeker_profiles
    const profileRows = await sql`
      SELECT "isAnonymous"
      FROM job_seeker_profiles
      WHERE "userId" = ${user.id}
      LIMIT 1
    `;

    // Default settings
    let anonymousMode = false;
    let showProfileInSearch = true;

    // Get isAnonymous from job_seeker_profiles if available
    if (profileRows.length > 0) {
      anonymousMode = profileRows[0].isAnonymous === true;
    }

    // Override with user_settings if available
    if (settingsRows.length > 0) {
      const settingValue = settingsRows[0].setting_value as string;
      const settings = JSON.parse(settingValue);
      
      if (typeof settings.anonymousMode === 'boolean') {
        anonymousMode = settings.anonymousMode;
      }
      if (typeof settings.showProfileInSearch === 'boolean') {
        showProfileInSearch = settings.showProfileInSearch;
      }
    }

    return NextResponse.json({
      anonymousMode,
      showProfileInSearch,
    });
  } catch (error) {
    console.error('Error fetching privacy settings:', error);
    return NextResponse.json(
      { error: 'Failed to fetch privacy settings', details: String(error) },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/user/settings/privacy
 * Update user's privacy settings in both user_settings and job_seeker_profiles tables
 * Updates job_seeker_profiles.isAnonymous and upserts to user_settings
 */
export async function PUT(req: NextRequest): Promise<NextResponse> {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();

    // Validate request body with Zod
    const validationResult = privacySettingsSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        {
          error: 'Invalid request body',
          details: validationResult.error.issues,
        },
        { status: 400 }
      );
    }

    const settings = validationResult.data;
    const settingValue = JSON.stringify(settings);

    // Update job_seeker_profiles.isAnonymous if the profile exists
    const profileRows = await sql`
      SELECT id
      FROM job_seeker_profiles
      WHERE "userId" = ${user.id}
      LIMIT 1
    `;

    if (profileRows.length > 0) {
      await sql`
        UPDATE job_seeker_profiles
        SET "isAnonymous" = ${settings.anonymousMode}, "updatedAt" = NOW()
        WHERE "userId" = ${user.id}
      `;
    }

    // Check if settings already exist in user_settings
    const existing = await sql`
      SELECT id FROM user_settings
      WHERE user_id = ${user.id} AND setting_key = 'privacy'
      LIMIT 1
    `;

    if (existing.length > 0) {
      // Update existing settings
      await sql`
        UPDATE user_settings
        SET setting_value = ${settingValue}, updated_at = NOW()
        WHERE user_id = ${user.id} AND setting_key = 'privacy'
      `;
    } else {
      // Insert new settings
      const id = newId('us');
      await sql`
        INSERT INTO user_settings (id, user_id, setting_key, setting_value, created_at, updated_at)
        VALUES (${id}, ${user.id}, 'privacy', ${settingValue}, NOW(), NOW())
      `;
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error saving privacy settings:', error);
    return NextResponse.json(
      { error: 'Failed to save privacy settings', details: String(error) },
      { status: 500 }
    );
  }
}
