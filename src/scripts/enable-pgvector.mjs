import { neon } from "@neondatabase/serverless";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env" });

const dbUrl = process.env.DATABASE_URL;
if (!dbUrl) {
  console.error("DATABASE_URL is not set in .env.local");
  process.exit(1);
}
const sql = neon(dbUrl);

async function enablePgvector() {
  try {
    console.log("Enabling pgvector extension...");
    await sql`CREATE EXTENSION IF NOT EXISTS vector;`;
    console.log("pgvector extension enabled successfully!");
  } catch (error) {
    console.error("Error enabling pgvector:", error);
    process.exit(1);
  }
}

enablePgvector();
