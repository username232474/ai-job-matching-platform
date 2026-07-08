import { neon } from '@neondatabase/serverless';
import { config } from 'dotenv';

config({ path: '.env.local' });
config({ path: '.env' });

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('DATABASE_URL is not set');
  process.exit(1);
}

const sql = neon(databaseUrl);

async function verify() {
  console.log('Verifying user_settings table...\n');
  
  try {
    // Check table exists
    const tableCheck = await sql`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'user_settings'
      ) as exists
    `;
    
    if (!tableCheck[0]?.exists) {
      console.error('✗ Table does not exist');
      process.exit(1);
    }
    console.log('✓ Table exists');
    
    // Check columns
    const columns = await sql`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'user_settings'
      ORDER BY ordinal_position
    `;
    
    const requiredColumns = ['id', 'user_id', 'setting_key', 'setting_value', 'created_at', 'updated_at'];
    const actualColumns = columns.map(c => c.column_name);
    
    for (const col of requiredColumns) {
      if (actualColumns.includes(col)) {
        console.log(`✓ Column "${col}" exists`);
      } else {
        console.error(`✗ Column "${col}" missing`);
        process.exit(1);
      }
    }
    
    // Check unique constraint
    const constraints = await sql`
      SELECT constraint_name, constraint_type
      FROM information_schema.table_constraints
      WHERE table_name = 'user_settings'
    `;
    
    const hasUniqueConstraint = constraints.some(c => 
      c.constraint_name === 'unique_user_setting' && c.constraint_type === 'UNIQUE'
    );
    
    if (hasUniqueConstraint) {
      console.log('✓ Unique constraint on (user_id, setting_key) exists');
    } else {
      console.error('✗ Unique constraint missing');
      process.exit(1);
    }
    
    // Check index
    const indexes = await sql`
      SELECT indexname
      FROM pg_indexes
      WHERE tablename = 'user_settings'
    `;
    
    const hasUserIdIndex = indexes.some(i => i.indexname === 'idx_user_settings_user_id');
    
    if (hasUserIdIndex) {
      console.log('✓ Index on user_id exists');
    } else {
      console.error('✗ Index on user_id missing');
      process.exit(1);
    }
    
    // Test insert/select/delete with existing user
    console.log('\nTesting basic operations...');
    
    // Find an existing user
    const existingUsers = await sql`
      SELECT id FROM users LIMIT 1
    `;
    
    if (existingUsers.length === 0) {
      console.log('⚠ No users found for testing insert/select - skipping data operations test');
      console.log('  (Foreign key constraint verified by migration)');
    } else {
      const testUserId = existingUsers[0].id;
      const testId = 'test-' + Date.now();
      
      // Clean up any leftover test data first
      await sql`DELETE FROM user_settings WHERE user_id = ${testUserId} AND setting_key = 'test_setting'`;
      
      // Insert
      await sql`
        INSERT INTO user_settings (id, user_id, setting_key, setting_value)
        VALUES (${testId}, ${testUserId}, 'test_setting', '{"enabled": true}'::jsonb)
      `;
      console.log('✓ Insert works');
      
      // Select
      const result = await sql`
        SELECT * FROM user_settings 
        WHERE id = ${testId}
      `;
      
      if (result.length === 1 && result[0].setting_key === 'test_setting') {
        console.log('✓ Select works');
      } else {
        console.error('✗ Select failed');
        process.exit(1);
      }
      
      // Test unique constraint
      const testId2 = 'test2-' + Date.now();
      try {
        await sql`
          INSERT INTO user_settings (id, user_id, setting_key, setting_value)
          VALUES (${testId2}, ${testUserId}, 'test_setting', '{"enabled": false}'::jsonb)
        `;
        console.error('✗ Unique constraint not enforced');
        // Clean up
        await sql`DELETE FROM user_settings WHERE id = ${testId} OR id = ${testId2}`;
        process.exit(1);
      } catch (err) {
        if (err.message && err.message.includes('unique_user_setting')) {
          console.log('✓ Unique constraint enforced');
        } else {
          throw err;
        }
      }
      
      // Delete test data
      await sql`DELETE FROM user_settings WHERE id = ${testId}`;
      console.log('✓ Delete works');
    }
    
    console.log('\n✅ All verifications passed!');
    console.log('\nThe user_settings table is ready for use.');
    console.log('Referenced by requirements: 1.1, 1.2');
    
    process.exit(0);
  } catch (err) {
    console.error('\n✗ Verification failed:', err.message);
    process.exit(1);
  }
}

verify();
