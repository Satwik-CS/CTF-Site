const db = require('../config/db');
try {
  db.exec(`
    ALTER TABLE users ADD COLUMN status TEXT DEFAULT 'active';
    ALTER TABLE users ADD COLUMN is_deleted INTEGER DEFAULT 0;
  `);
  console.log("Migration complete: Added status and is_deleted to users table.");
} catch (err) {
  if (err.message.includes('duplicate column name')) {
    console.log("Migration already applied.");
  } else {
    console.error("Migration failed:", err);
  }
}
