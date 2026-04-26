const db = require('../config/db');
const bcrypt = require('bcryptjs');

console.log('Initializing database tables...');

// Create queries
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT DEFAULT 'participant',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS teams (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    team_id TEXT UNIQUE,
    team_name TEXT NOT NULL,
    team_size INTEGER NOT NULL,
    score INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS team_members (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    team_id INTEGER REFERENCES teams(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    member_name TEXT NOT NULL,
    email TEXT
  );

  CREATE TABLE IF NOT EXISTS challenges (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    points INTEGER NOT NULL,
    category TEXT,
    environment_url TEXT,
    flags TEXT NOT NULL,
    is_active BOOLEAN DEFAULT 1,
    created_by INTEGER REFERENCES users(id),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS submissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    team_id INTEGER REFERENCES teams(id) ON DELETE CASCADE,
    challenge_id INTEGER REFERENCES challenges(id) ON DELETE CASCADE,
    submitted_flag TEXT NOT NULL,
    is_correct BOOLEAN NOT NULL,
    submitted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    ip_address TEXT,
    user_agent TEXT,
    mac_address TEXT
  );

  CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    actor TEXT,
    action TEXT,
    details TEXT,
    ip_address TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS suspicious_flags (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    team_id INTEGER REFERENCES teams(id) ON DELETE CASCADE,
    reason TEXT,
    details TEXT,
    reviewed BOOLEAN DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

console.log('Database tables created successfully.');

// User Seed
const insertUser = db.prepare('INSERT OR IGNORE INTO users (username, password_hash, role) VALUES (?, ?, ?)');
const hashPass = (pass) => bcrypt.hashSync(pass, 10);

const superadminRes = insertUser.run('superadmin', hashPass('hackera@2025'), 'superadmin');
const adminRes = insertUser.run('admin1', hashPass('admin@123'), 'admin');

if (superadminRes.changes > 0) {
  console.log('Superadmin crested.');
}

// Participant Test Data Seed
const insertTeam = db.prepare('INSERT OR IGNORE INTO teams (team_id, team_name, team_size) VALUES (?, ?, ?)');
const insertMember = db.prepare('INSERT INTO team_members (team_id, user_id, member_name, email) VALUES (?, ?, ?, ?)');

const testParticipant = insertUser.run('team_user', hashPass('test@123'), 'participant');
let testUserId = testParticipant.lastInsertRowid;

if (testParticipant.changes === 0) {
    const userRow = db.prepare('SELECT id FROM users WHERE username = ?').get('team_user');
    testUserId = userRow ? userRow.id : null;
}

const teamRes1 = insertTeam.run('201', 'Byte Bandits', 2);
let team1Id = teamRes1.lastInsertRowid;
if (teamRes1.changes === 0) {
    const teamRow = db.prepare('SELECT id FROM teams WHERE team_id = ?').get('201');
    team1Id = teamRow ? teamRow.id : null;
}

if (teamRes1.changes > 0 && testUserId && team1Id) {
    insertMember.run(team1Id, testUserId, 'Alice', 'alice@example.com');
    insertMember.run(team1Id, null, 'Bob', 'bob@example.com');
}

const teamRes2 = insertTeam.run('301', 'Null Pointers', 3);
// Sample Challenges Seed
const insertChallenge = db.prepare('INSERT INTO challenges (title, description, points, category, environment_url, flags) SELECT ?, ?, ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM challenges WHERE title = ?)');

insertChallenge.run(
  'Direct Browser Injections',
  'Find the hidden parameters in the web interface and inject SQL to bypass the login.\n\n**Hint:** Look for the hidden inputs in the HTML source.',
  100,
  'Web',
  'http://challenge-web.hackera.local:8001',
  'flag{sqli_byp4ss_m4ster}',
  'Direct Browser Injections'
);

insertChallenge.run(
  'RSA Basics',
  'We intercepted this message. We know the public key is `e=65537`, and the modulus `n is ...`. Can you crack the private key?',
  150,
  'Crypto',
  '',
  'flag{f4ctor1ng_n_is_h4rd}\nflag{factoring_n_is_hard}',
  'RSA Basics'
);

insertChallenge.run(
  'The Stolen Secrets',
  'Our CEO got phished, and they downloaded a weird photo. We think there is hidden data inside. Recover it.',
  200,
  'Forensics',
  '',
  'flag{steg4no_l3v3l_up}',
  'The Stolen Secrets'
);

console.log('Seed data inserted.');
