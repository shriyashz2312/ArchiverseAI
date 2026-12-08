/**
 * ArchiVerse AI — SQLite Database Layer
 * Manages the local SQLite database for reconstruction records and spatial components.
 * Uses better-sqlite3 for synchronous, reliable, zero-config local persistence.
 */

import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

// ---------------------------------------------------------------------------
// Database file location: <project_root>/data/archiverse.db
// ---------------------------------------------------------------------------
const DATA_DIR = path.join(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'archiverse.db');

// Ensure the data directory exists at startup
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  console.log(`[Database] Created data directory: ${DATA_DIR}`);
}

// ---------------------------------------------------------------------------
// Open / create the database
// ---------------------------------------------------------------------------
let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (_db) return _db;
  _db = new Database(DB_PATH, { verbose: undefined });
  // Enforce foreign keys
  _db.pragma('journal_mode = WAL');
  _db.pragma('foreign_keys = ON');
  initializeSchema(_db);
  console.log(`[Database] SQLite connected: ${DB_PATH}`);
  return _db;
}

// ---------------------------------------------------------------------------
// Schema bootstrap
// ---------------------------------------------------------------------------
function initializeSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS reconstruction_records (
      id                INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id        TEXT    NOT NULL UNIQUE,
      blueprint_name    TEXT,
      blueprint_ref     TEXT,
      predicted_class   TEXT,
      confidence        REAL,
      matched_template  TEXT,
      reconstruction_status TEXT NOT NULL DEFAULT 'PENDING',
      processing_time_ms    INTEGER,
      wall_count        INTEGER,
      room_count        INTEGER,
      component_count   INTEGER,
      gate_count        INTEGER,
      checkin_count     INTEGER,
      security_count    INTEGER,
      baggage_count     INTEGER,
      elevator_count    INTEGER,
      stair_count       INTEGER,
      source            TEXT,
      created_at        TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
    );

    CREATE TABLE IF NOT EXISTS spatial_components (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id      TEXT    NOT NULL,
      component_type  TEXT,
      component_name  TEXT,
      x               REAL,
      y               REAL,
      z               REAL,
      width           REAL,
      height          REAL,
      depth           REAL,
      FOREIGN KEY (session_id) REFERENCES reconstruction_records(session_id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_spatial_session ON spatial_components(session_id);
    CREATE INDEX IF NOT EXISTS idx_records_created ON reconstruction_records(created_at DESC);
  `);
  console.log('[Database] Schema initialized.');
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
export interface ReconstructionRecord {
  id: number;
  session_id: string;
  blueprint_name: string | null;
  blueprint_ref: string | null;
  predicted_class: string | null;
  confidence: number | null;
  matched_template: string | null;
  reconstruction_status: 'SUCCESS' | 'FAILED' | 'PENDING';
  processing_time_ms: number | null;
  wall_count: number | null;
  room_count: number | null;
  component_count: number | null;
  gate_count: number | null;
  checkin_count: number | null;
  security_count: number | null;
  baggage_count: number | null;
  elevator_count: number | null;
  stair_count: number | null;
  source: string | null;
  created_at: string;
}

export interface SpatialComponent {
  id: number;
  session_id: string;
  component_type: string | null;
  component_name: string | null;
  x: number | null;
  y: number | null;
  z: number | null;
  width: number | null;
  height: number | null;
  depth: number | null;
}

export interface DatabaseStats {
  total: number;
  successful: number;
  failed: number;
  avgProcessingMs: number | null;
  avgConfidence: number | null;
  layoutDistribution: { predicted_class: string; count: number }[];
}

export interface InsertRecordPayload {
  session_id: string;
  blueprint_name?: string | null;
  blueprint_ref?: string | null;
  predicted_class?: string | null;
  confidence?: number | null;
  matched_template?: string | null;
  reconstruction_status: 'SUCCESS' | 'FAILED' | 'PENDING';
  processing_time_ms?: number | null;
  wall_count?: number | null;
  room_count?: number | null;
  component_count?: number | null;
  gate_count?: number | null;
  checkin_count?: number | null;
  security_count?: number | null;
  baggage_count?: number | null;
  elevator_count?: number | null;
  stair_count?: number | null;
  source?: string | null;
}

// ---------------------------------------------------------------------------
// CRUD helpers
// ---------------------------------------------------------------------------

/** Insert a new reconstruction record. Returns the new row id. */
export function insertRecord(payload: InsertRecordPayload): number {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO reconstruction_records (
      session_id, blueprint_name, blueprint_ref,
      predicted_class, confidence, matched_template,
      reconstruction_status, processing_time_ms,
      wall_count, room_count, component_count,
      gate_count, checkin_count, security_count,
      baggage_count, elevator_count, stair_count, source
    ) VALUES (
      @session_id, @blueprint_name, @blueprint_ref,
      @predicted_class, @confidence, @matched_template,
      @reconstruction_status, @processing_time_ms,
      @wall_count, @room_count, @component_count,
      @gate_count, @checkin_count, @security_count,
      @baggage_count, @elevator_count, @stair_count, @source
    )
  `);
  const result = stmt.run({
    session_id: payload.session_id,
    blueprint_name: payload.blueprint_name ?? null,
    blueprint_ref: payload.blueprint_ref ?? null,
    predicted_class: payload.predicted_class ?? null,
    confidence: payload.confidence ?? null,
    matched_template: payload.matched_template ?? null,
    reconstruction_status: payload.reconstruction_status,
    processing_time_ms: payload.processing_time_ms ?? null,
    wall_count: payload.wall_count ?? null,
    room_count: payload.room_count ?? null,
    component_count: payload.component_count ?? null,
    gate_count: payload.gate_count ?? null,
    checkin_count: payload.checkin_count ?? null,
    security_count: payload.security_count ?? null,
    baggage_count: payload.baggage_count ?? null,
    elevator_count: payload.elevator_count ?? null,
    stair_count: payload.stair_count ?? null,
    source: payload.source ?? null,
  });
  return result.lastInsertRowid as number;
}

/** Fetch all reconstruction records ordered newest-first. */
export function getAllRecords(): ReconstructionRecord[] {
  const db = getDb();
  return db.prepare(
    `SELECT * FROM reconstruction_records ORDER BY created_at DESC`
  ).all() as ReconstructionRecord[];
}

/** Fetch a single record by its integer id. */
export function getRecordById(id: number): ReconstructionRecord | undefined {
  const db = getDb();
  return db.prepare(
    `SELECT * FROM reconstruction_records WHERE id = ?`
  ).get(id) as ReconstructionRecord | undefined;
}

/** Fetch spatial components for a session. */
export function getSpatialComponents(sessionId: string): SpatialComponent[] {
  const db = getDb();
  return db.prepare(
    `SELECT * FROM spatial_components WHERE session_id = ?`
  ).all(sessionId) as SpatialComponent[];
}

/** Delete a reconstruction record (cascades to spatial_components). */
export function deleteRecord(id: number): boolean {
  const db = getDb();
  const result = db.prepare(
    `DELETE FROM reconstruction_records WHERE id = ?`
  ).run(id);
  return result.changes > 0;
}

/** Aggregate statistics for the dashboard. */
export function getStats(): DatabaseStats {
  const db = getDb();

  const totals = db.prepare(`
    SELECT
      COUNT(*) AS total,
      SUM(CASE WHEN reconstruction_status = 'SUCCESS' THEN 1 ELSE 0 END) AS successful,
      SUM(CASE WHEN reconstruction_status = 'FAILED'  THEN 1 ELSE 0 END) AS failed,
      AVG(CASE WHEN processing_time_ms IS NOT NULL THEN processing_time_ms END) AS avgProcessingMs,
      AVG(CASE WHEN confidence IS NOT NULL THEN confidence END)            AS avgConfidence
    FROM reconstruction_records
  `).get() as any;

  const distribution = db.prepare(`
    SELECT predicted_class, COUNT(*) AS count
    FROM reconstruction_records
    WHERE predicted_class IS NOT NULL
    GROUP BY predicted_class
    ORDER BY count DESC
  `).all() as { predicted_class: string; count: number }[];

  return {
    total: totals.total ?? 0,
    successful: totals.successful ?? 0,
    failed: totals.failed ?? 0,
    avgProcessingMs: totals.avgProcessingMs ?? null,
    avgConfidence: totals.avgConfidence ?? null,
    layoutDistribution: distribution,
  };
}
