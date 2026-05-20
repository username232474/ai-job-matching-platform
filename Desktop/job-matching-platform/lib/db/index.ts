import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';

// Use the connection string from environment variables
const connectionString = process.env.DATABASE_URL!;

// Create SQL client
const sql = neon(connectionString);

// Create Drizzle client
export const db = drizzle(sql);

// Export sql for raw queries when needed
export { sql };
