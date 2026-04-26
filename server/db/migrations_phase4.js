const db = require('../config/db');
try {
  // Alter challenges
  db.exec("ALTER TABLE challenges ADD COLUMN difficulty TEXT DEFAULT 'Easy';");
  db.exec("ALTER TABLE challenges ADD COLUMN timer_duration INTEGER DEFAULT 60;"); // minutes

  // Note: if columns already exist, this throws error but we catch it.
} catch (e) { console.log('Columns may already exist', e.message) }

try {
  // Create timers table
  db.exec(`
    CREATE TABLE IF NOT EXISTS challenge_timers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      team_id INTEGER NOT NULL,
      challenge_id INTEGER NOT NULL,
      started_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE,
      FOREIGN KEY (challenge_id) REFERENCES challenges(id) ON DELETE CASCADE,
      UNIQUE(team_id, challenge_id)
    );
  `);
  console.log("Migration Phase 4 complete: Applied schemas.");
} catch (err) {
  console.error("Migration failed:", err);
}
