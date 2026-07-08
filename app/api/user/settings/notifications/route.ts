import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@backend/lib/auth/get-user';
import { sql } from '@backend/lib/db/client';
import { newId } from '@backend/lib/db/ids';
import { z } from 'zod';

// Validation schema for notification settings
const notificationSettingsSchema = z.object({
  emailNotifications: z.boolean(),
  pushNotifications: z.boolean(),
  jobAlertFrequency: z.enum(['instant', 'daily', 'weekly', 'off']),
});

/**
 * GET /api/user/settings/notifications
 * Fetch user's notification settings from the database
 */
export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Fetch notification settings from user_settings table
    const rows = await sql`
      SELECT setting_value
      FROM user_settings
      WHERE user_id = ${user.id} AND setting_key = 'notifications'
      LIMIT 1
    `;

    if (rows.length === 0) {
      // Return default settings if none exist
      return NextResponse.json({
        emailNotifications: true,
        pushNotifications: true,
        jobAlertFrequency: 'daily',
      });
    }

    const settingValue = rows[0].setting_value as string;
    const settings = JSON.parse(settingValue);

    return NextResponse.json(settings);
  } catch (error) {
    console.error('Error fetching notification settings:', error);
    return NextResponse.json(
      { error: 'Failed to fetch notification settings', details: String(error) },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/user/settings/notifications
 * Upsert user's notification settings to the database
 */
export async function PUT(req: NextRequest): Promise<NextResponse> {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();

    // Validate request body with Zod
    const validationResult = notificationSettingsSchema.safeParse(body);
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

    // Check if settings already exist
    const existing = await sql`
      SELECT id FROM user_settings
      WHERE user_id = ${user.id} AND setting_key = 'notifications'
      LIMIT 1
    `;

    if (existing.length > 0) {
      // Update existing settings
      await sql`
        UPDATE user_settings
        SET setting_value = ${settingValue}, updated_at = NOW()
        WHERE user_id = ${user.id} AND setting_key = 'notifications'
      `;
    } else {
      // Insert new settings
      const id = newId('us');
      await sql`
        INSERT INTO user_settings (id, user_id, setting_key, setting_value, created_at, updated_at)
        VALUES (${id}, ${user.id}, 'notifications', ${settingValue}, NOW(), NOW())
      `;
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error saving notification settings:', error);
    return NextResponse.json(
      { error: 'Failed to save notification settings', details: String(error) },
      { status: 500 }
    );
  }
}
