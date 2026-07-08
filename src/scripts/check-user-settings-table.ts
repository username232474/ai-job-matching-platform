import { sql } from '@backend/lib/db/client';

async function checkTable() {
  try {
    console.log('Checking if user_settings table exists...');
    
    // Try to query the table
    const result = await sql`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'user_settings'
      ) as exists;
    `;
    
    const exists = result[0]?.exists;
    console.log(`user_settings table exists: ${exists}`);
    
    if (!exists) {
      console.log('\n⚠️  WARNING: user_settings table does not exist yet.');
      console.log('This table will be created in task 1.3.');
      console.log('For now, the API endpoint will fail when called until the table is created.\n');
    } else {
      console.log('✅ user_settings table exists and is ready to use.\n');
    }
    
    process.exit(0);
  } catch (error) {
    console.error('Error checking table:', error);
    process.exit(1);
  }
}

checkTable();
