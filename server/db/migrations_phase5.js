const db = require('../config/db');

try {
  // Submissions member tracking
  db.exec("ALTER TABLE submissions ADD COLUMN member_id INTEGER REFERENCES team_members(id) ON DELETE SET NULL;");
} catch (e) { console.log('submissions.member_id may already exist', e.message); }

try {
  // Active sessions member tracking
  db.exec("ALTER TABLE active_sessions ADD COLUMN member_id INTEGER REFERENCES team_members(id) ON DELETE CASCADE;");
} catch (e) { console.log('active_sessions.member_id may already exist', e.message); }

console.log("Migration Phase 5 complete: Applied member_id tracking to submissions and sessions.");
