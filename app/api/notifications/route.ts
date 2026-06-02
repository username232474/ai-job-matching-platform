import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';

const sql = neon(process.env.DATABASE_URL!);
const SECRET = process.env.JWT_SECRET || 'secret';

async function getUser() {
  const token = (await cookies()).get('auth_token')?.value;
  if (!token) return null;
  try {
    return jwt.verify(token, SECRET) as any;
  } catch {
    return null;
  }
}

export async function GET() {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const notifications = await sql`
      SELECT * FROM notifications 
      WHERE user_id = ${user.id} 
      ORDER BY created_at DESC 
      LIMIT 50
    `;

    const unreadCount = notifications.filter(n => !n.is_read).length;

    return NextResponse.json({ notifications, unreadCount });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch notifications' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { title, message, type } = await request.json();

    const result = await sql`
      INSERT INTO notifications (user_id, title, message, type, is_read)
      VALUES (${user.id}, ${title}, ${message}, ${type}, false)
      RETURNING *
    `;

    return NextResponse.json({ notification: result[0] });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create notification' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (id === 'all') {
      await sql`
        UPDATE notifications SET is_read = true WHERE user_id = ${user.id}
      `;
    } else {
      await sql`
        UPDATE notifications SET is_read = true WHERE id = ${id} AND user_id = ${user.id}
      `;
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to mark as read' }, { status: 500 });
  }
}
