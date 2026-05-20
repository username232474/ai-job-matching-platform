import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const databaseUrl = process.env.DATABASE_URL;
    
    if (!databaseUrl) {
      console.error('DATABASE_URL is not set in .env.local');
      return NextResponse.json(
        { 
          success: false, 
          error: 'DATABASE_URL environment variable is not set',
          message: 'Please check your .env.local file'
        },
        { status: 500 }
      );
    }
    
    console.log('Attempting to connect...');
    const sql = neon(databaseUrl);
    
    const result = await sql`
      SELECT 
        current_database() as database_name,
        current_user as user,
        version() as postgres_version
    `;
    
    return NextResponse.json({
      success: true,
      message: '✅ Database connected successfully!',
      database: result[0]
    });
  } catch (error: unknown) {
    console.error('Database error:', error);
    
    // Provide helpful error message
    let errorMessage = 'Unknown error';
    let suggestion = '';
    
    if (error instanceof Error) {
      errorMessage = error.message;
      
      if (errorMessage.includes('password authentication failed')) {
        suggestion = 'The password is incorrect. Please check your connection string from Neon.';
      } else if (errorMessage.includes('Connection terminated')) {
        suggestion = 'Network issue. Check your internet connection.';
      } else if (errorMessage.includes('database does not exist')) {
        suggestion = 'The database name is incorrect. Check your connection string.';
      }
    }
    
    return NextResponse.json(
      { 
        success: false, 
        error: errorMessage,
        suggestion: suggestion,
        message: '❌ Failed to connect to database'
      },
      { status: 500 }
    );
  }
}
