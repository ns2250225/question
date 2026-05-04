import Database from '@tauri-apps/plugin-sql';
import { isTauri } from '@tauri-apps/api/core';

let dbInstance: Database | null = null;
let isInitializing = false;

export async function getDb(): Promise<Database> {
  if (dbInstance) return dbInstance;
  
  // Add a fallback check for browser environment
  if (!isTauri()) {
    throw new Error('Database functionality is only available in Tauri desktop environment');
  }
  
  dbInstance = await Database.load('sqlite:question_mind.db');
  return dbInstance;
}

export async function initDb() {
  if (isInitializing) return;
  isInitializing = true;
  try {
    const db = await getDb();
    
    // Create Questions table
    await db.execute(`
      CREATE TABLE IF NOT EXISTS questions (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT,
        tags TEXT, -- JSON array
        status TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create Materials table
    await db.execute(`
      CREATE TABLE IF NOT EXISTS materials (
        id TEXT PRIMARY KEY,
        question_id TEXT NOT NULL,
        type TEXT NOT NULL,
        content TEXT,
        summary TEXT,
        source TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(question_id) REFERENCES questions(id)
      )
    `);

    // Create CognitionCards table
    await db.execute(`
      CREATE TABLE IF NOT EXISTS cognition_cards (
        id TEXT PRIMARY KEY,
        question_id TEXT NOT NULL,
        conclusion TEXT NOT NULL,
        reasons TEXT, -- JSON array
        counter_examples TEXT, -- JSON array
        boundaries TEXT, -- JSON array
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(question_id) REFERENCES questions(id)
      )
    `);
  } finally {
    isInitializing = false;
  }
}
