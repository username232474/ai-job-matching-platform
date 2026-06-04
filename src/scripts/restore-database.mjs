import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL!);

async function restoreDatabase(backupFile: string) {
  console.log(`Starting database restore from ${backupFile}...`);
  
  try {
    // Read backup file
    const backup = require(backupFile);
    
    // Restore each table
    for (const table of backup.tables) {
      const tableName = table.name;
      const data = table.data;
      
      console.log(`Restoring table: ${tableName}`);
      
      // Clear existing data
      await sql`TRUNCATE TABLE ${sql.unsafe(tableName)} CASCADE`;
      
      // Insert backup data
      for (const row of data) {
        const columns = Object.keys(row);
        const values = Object.values(row);
        
        await sql`
          INSERT INTO ${sql.unsafe(tableName)} (${sql.unsafe(columns.join(', '))})
          VALUES (${sql.unsafe(values.join(', '))})
        `;
      }
      
      console.log(`Restored ${data.length} rows to ${tableName}`);
    }
    
    console.log('Database restore completed successfully');
  } catch (error) {
    console.error('Database restore failed:', error);
    process.exit(1);
  }
}

const backupFile = process.argv[2];
if (!backupFile) {
  console.error('Please provide backup file path');
  process.exit(1);
}

restoreDatabase(backupFile);
