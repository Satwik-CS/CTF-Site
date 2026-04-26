const express = require('express');
const db = require('../config/db');
const bcrypt = require('bcryptjs');
const { requireRole } = require('../middleware/auth');

const router = express.Router();

// --- TEAMS ---
router.get('/teams', (req, res) => {
  const teams = db.prepare('SELECT * FROM teams').all();
  // enrich with members
  const enriched = teams.map(t => {
    const members = db.prepare('SELECT * FROM team_members WHERE team_id = ?').all(t.id);
    const solved = db.prepare('SELECT COUNT(*) as c FROM submissions WHERE team_id = ? AND is_correct = 1').get(t.id).c;
    return { ...t, members, solved };
  });
  res.json(enriched);
});

router.get('/teams/:id', (req, res) => {
  const teamId = req.params.id;
  const team = db.prepare('SELECT * FROM teams WHERE id = ?').get(teamId);
  if (!team) return res.status(404).json({ error: 'Not found' });
  
  team.members = db.prepare('SELECT * FROM team_members WHERE team_id = ?').all(teamId);
  team.submissions = db.prepare(`
    SELECT s.*, c.title as challenge_title 
    FROM submissions s 
    LEFT JOIN challenges c ON s.challenge_id = c.id
    WHERE s.team_id = ? 
    ORDER BY s.submitted_at DESC
  `).all(teamId);
  team.suspicious_flags = db.prepare('SELECT * FROM suspicious_flags WHERE team_id = ?').all(teamId);
  
  res.json(team);
});

router.post('/teams/:id/assign-team-id', (req, res) => {
  const { team_id } = req.body;
  if (!team_id) return res.status(400).json({ error: 'Team ID required' });
  
  try {
    db.prepare('UPDATE teams SET team_id = ? WHERE id = ?').run(team_id, req.params.id);
    res.json({ message: 'Team ID assigned' });
  } catch (err) {
    if (err.message.includes('UNIQUE constraint failed')) {
       return res.status(400).json({ error: 'Team ID already in use' });
    }
    return res.status(500).json({ error: 'Database error' });
  }
});

router.put('/teams/:id', (req, res) => {
  const { team_name, points, team_size, score, members } = req.body;
  const targetScore = score !== undefined ? score : points;
  const tx = db.transaction(() => {
    db.prepare('UPDATE teams SET team_name = COALESCE(?, team_name), score = COALESCE(?, score), team_size = COALESCE(?, team_size) WHERE id = ?').run(team_name, targetScore, team_size, req.params.id);
    if (members && Array.isArray(members)) {
       const existing = db.prepare('SELECT id FROM team_members WHERE team_id = ?').all(req.params.id).map(r => r.id);
       const keepIds = members.filter(m => m.id).map(m => m.id);
       const toDelete = existing.filter(id => !keepIds.includes(id));
       if (toDelete.length > 0) {
           const placeholders = toDelete.map(()=>'?').join(',');
           db.prepare(`DELETE FROM team_members WHERE id IN (${placeholders})`).run(...toDelete);
       }
       const insertM = db.prepare('INSERT INTO team_members (team_id, member_name, email) VALUES (?, ?, ?)');
       const updateM = db.prepare('UPDATE team_members SET member_name = ?, email = ? WHERE id = ?');
       members.forEach(m => {
          if (m.id) {
             updateM.run(m.member_name || m.name, m.email, m.id);
          } else {
             insertM.run(req.params.id, m.member_name || m.name, m.email);
          }
       });
    }
    db.prepare('INSERT INTO audit_logs (actor, action, details) VALUES (?, ?, ?)')
      .run(String(req.user.role), 'TEAM_EDITED', JSON.stringify({ targetTeam: req.params.id }));
  });
  tx();
  res.json({ message: 'Team updated' });
});

router.delete('/teams/:id', (req, res) => {
  const tx = db.transaction(() => {
     db.prepare('DELETE FROM teams WHERE id = ?').run(req.params.id);
     db.prepare('DELETE FROM team_members WHERE team_id = ?').run(req.params.id);
     db.prepare('DELETE FROM submissions WHERE team_id = ?').run(req.params.id);
  });
  tx();
  db.prepare('INSERT INTO audit_logs (actor, action, details) VALUES (?, ?, ?)')
    .run(String(req.user.role), 'TEAM_DELETED', JSON.stringify({ targetTeam: req.params.id }));
  res.json({ message: 'Team deleted' });
});

// --- CHALLENGES ---
router.get('/challenges', (req, res) => {
  const challenges = db.prepare('SELECT * FROM challenges').all();
  const enriched = challenges.map(c => {
    const subs = db.prepare('SELECT COUNT(*) as c FROM submissions WHERE challenge_id = ?').get(c.id).c;
    return { ...c, submissions_count: subs };
  });
  res.json(enriched);
});

router.post('/challenges', (req, res) => {
  const { title, description, points, category, environment_url, flags, is_active, difficulty, timer_duration } = req.body;
  db.prepare(`
    INSERT INTO challenges (title, description, points, category, environment_url, flags, is_active, created_by, difficulty, timer_duration)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, COALESCE(?, 'Easy'), COALESCE(?, 60))
  `).run(title, description, points, category, environment_url || '', flags, is_active ? 1 : 0, req.user.userId, difficulty, timer_duration);
  res.json({ message: 'Challenge created' });
});

router.put('/challenges/:id', (req, res) => {
  const { title, description, points, category, environment_url, flags, is_active, difficulty, timer_duration } = req.body;
  db.prepare(`
    UPDATE challenges SET title=?, description=?, points=?, category=?, environment_url=?, flags=?, is_active=?, difficulty=COALESCE(?, difficulty), timer_duration=COALESCE(?, timer_duration)
    WHERE id = ?
  `).run(title, description, points, category, environment_url || '', flags, is_active ? 1 : 0, difficulty, timer_duration, req.params.id);
  res.json({ message: 'Challenge updated' });
});

// --- USERS (Superadmin only) ---
router.get('/users', requireRole(['superadmin']), (req, res) => {
  const users = db.prepare('SELECT id, username, role, created_at FROM users').all();
  res.json(users);
});

router.post('/users', requireRole(['superadmin']), (req, res) => {
  const { username, password } = req.body;
  const hash = bcrypt.hashSync(password, 10);
  try {
    db.prepare('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)').run(username, hash, 'admin');
    res.json({ message: 'Admin created' });
  } catch (err) {
    res.status(400).json({ error: 'Username taken' });
  }
});

// --- SUSPICIOUS FLAGS ---
router.get('/suspicious', (req, res) => {
  const flags = db.prepare(`
    SELECT s.*, t.team_name, t.team_id as display_team_id 
    FROM suspicious_flags s 
    LEFT JOIN teams t ON s.team_id = t.id
    ORDER BY s.reviewed ASC, s.created_at DESC
  `).all();
  res.json(flags);
});

router.post('/suspicious/:id/review', (req, res) => {
  db.prepare('UPDATE suspicious_flags SET reviewed = 1 WHERE id = ?').run(req.params.id);
  res.json({ message: 'Marked as reviewed' });
});

// --- STATS & AUDIT LOGS ---
router.get('/stats', (req, res) => {
  const totalTeams = db.prepare("SELECT COUNT(*) as c FROM teams WHERE team_id IS NOT NULL").get().c;
  const activeChallenges = db.prepare("SELECT COUNT(*) as c FROM challenges WHERE is_active = 1").get().c;
  const totalSubmissions = db.prepare("SELECT COUNT(*) as c FROM submissions").get().c;
  const flaggedTeams = db.prepare("SELECT COUNT(DISTINCT team_id) as c FROM suspicious_flags").get().c;
  
  res.json({ totalTeams, activeChallenges, totalSubmissions, flaggedTeams });
});

router.get('/submissions', (req, res) => {
    const subs = db.prepare(`
      SELECT s.id, s.submitted_flag, s.is_correct, s.submitted_at, s.ip_address, s.user_agent,
             c.title as challenge_title, t.team_name, t.team_id as display_team_id,
             tm.member_name as member_name, ct.started_at
      FROM submissions s
      JOIN challenges c ON s.challenge_id = c.id
      JOIN teams t ON s.team_id = t.id
      LEFT JOIN team_members tm ON s.member_id = tm.id
      LEFT JOIN challenge_timers ct ON s.team_id = ct.team_id AND s.challenge_id = ct.challenge_id
      ORDER BY s.is_correct DESC, s.submitted_at DESC
      LIMIT 100
    `).all();
    res.json(subs);
  });

router.get('/audit-logs', (req, res) => {
  const logs = db.prepare('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 200').all();
  res.json(logs);
});

// --- PARTICIPANTS MANAGEMENT ---
router.get('/participants', (req, res) => {
  const users = db.prepare(`
    SELECT u.id, u.username, u.role, u.created_at, u.status, u.is_deleted,
           tm.member_name as member_name, tm.email,
           t.team_name, t.team_id as display_team_id
    FROM users u
    LEFT JOIN team_members tm ON u.id = tm.user_id
    LEFT JOIN teams t ON tm.team_id = t.id
    WHERE u.is_deleted = 0
  `).all();
  res.json(users);
});

router.get('/participants/:id', (req, res) => {
   const userId = req.params.id;
   const user = db.prepare(`
    SELECT u.id, u.username, u.role, u.created_at, u.status,
           tm.member_name, tm.email,
           t.id as team_db_id, t.team_name, t.team_id as display_team_id, t.team_size
    FROM users u
    LEFT JOIN team_members tm ON u.id = tm.user_id
    LEFT JOIN teams t ON tm.team_id = t.id
    WHERE u.id = ?
   `).get(userId);

   if(!user) return res.status(404).json({error: 'Not found'});

   let submissions = [];
   let suspicious_flags = [];
   let audit_trail = [];
   let teammates = [];

   if (user.team_db_id) {
     submissions = db.prepare(`
       SELECT s.*, c.title as challenge_title 
       FROM submissions s 
       JOIN challenges c ON s.challenge_id = c.id
       WHERE s.team_id = ? ORDER BY s.submitted_at DESC
     `).all(user.team_db_id);

     suspicious_flags = db.prepare('SELECT * FROM suspicious_flags WHERE team_id = ?').all(user.team_db_id);
     teammates = db.prepare('SELECT member_name, email FROM team_members WHERE team_id = ?').all(user.team_db_id);
   }

   // IP logs from audit
   audit_trail = db.prepare(`SELECT * FROM audit_logs WHERE actor = ? ORDER BY created_at DESC`).all(user.username);
   
   // Network Info
   const network = db.prepare(`SELECT ip_address, user_agent FROM submissions WHERE team_id = ? ORDER BY submitted_at DESC LIMIT 1`).get(user.team_db_id);

   res.json({ ...user, submissions, suspicious_flags, audit_trail, teammates, network });
});

router.put('/participants/:id', (req, res) => {
  const { member_name, email, status, password, team_id_display } = req.body;
  const userId = req.params.id;
  
  if (status) {
     db.prepare('UPDATE users SET status = ? WHERE id = ?').run(status, userId);
  }
  
  if (password && password.trim() !== '') {
     const hash = bcrypt.hashSync(password, 10);
     db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hash, userId);
  }

  if (member_name || email) {
      db.prepare('UPDATE team_members SET member_name = COALESCE(?, member_name), email = COALESCE(?, email) WHERE user_id = ?')
        .run(member_name, email, userId);
  }

  // Update real team_id string
  if (team_id_display) {
      const user = db.prepare('SELECT team_id FROM team_members WHERE user_id = ?').get(userId);
      if(user && user.team_id) {
         db.prepare('UPDATE teams SET team_id = ? WHERE id = ?').run(team_id_display, user.team_id);
      }
  }
  
  db.prepare('INSERT INTO audit_logs (actor, action, details) VALUES (?, ?, ?)')
      .run(req.user.role, 'PARTICIPANT_EDITED', JSON.stringify({ targetUser: userId }));

  res.json({ message: 'Updated successfully' });
});

router.delete('/participants/:id', (req, res) => {
  // Soft Delete
  db.prepare('UPDATE users SET is_deleted = 1 WHERE id = ?').run(req.params.id);
  db.prepare('INSERT INTO audit_logs (actor, action, details) VALUES (?, ?, ?)')
      .run(req.user.role, 'PARTICIPANT_DELETED', JSON.stringify({ targetUser: req.params.id }));
  res.json({ message: 'Deleted' });
});

router.post('/participants/:id/suspend', (req, res) => {
  db.prepare("UPDATE users SET status = 'suspended' WHERE id = ?").run(req.params.id);
  db.prepare('INSERT INTO audit_logs (actor, action, details) VALUES (?, ?, ?)')
      .run(req.user.role, 'PARTICIPANT_SUSPENDED', JSON.stringify({ targetUser: req.params.id }));
  res.json({ message: 'Suspended' });
});

router.post('/participants/:id/unsuspend', (req, res) => {
  db.prepare("UPDATE users SET status = 'active' WHERE id = ?").run(req.params.id);
  db.prepare('INSERT INTO audit_logs (actor, action, details) VALUES (?, ?, ?)')
      .run(req.user.role, 'PARTICIPANT_UNSUSPENDED', JSON.stringify({ targetUser: req.params.id }));
  res.json({ message: 'Unsuspended' });
});

// --- NEW LIVE ALERTS ENDPOINTS ---
router.get('/suspicious/count', (req, res) => {
  const count = db.prepare("SELECT COUNT(*) as c FROM suspicious_flags WHERE reviewed = 0").get().c;
  // Also optionally return the last 5 for the dropdown
  const latest = db.prepare(`SELECT s.*, t.team_name, t.team_id as display_team_id FROM suspicious_flags s LEFT JOIN teams t ON s.team_id = t.id WHERE s.reviewed=0 ORDER BY s.created_at DESC LIMIT 5`).all();
  res.json({ count, latest });
});

router.get('/submissions/live', (req, res) => {
  const subs = db.prepare(`
    SELECT s.id, s.submitted_flag, s.is_correct, s.submitted_at, s.ip_address, s.user_agent,
           c.title as challenge_title, t.team_name, t.team_id as display_team_id,
           (SELECT reason FROM suspicious_flags sf WHERE sf.team_id = s.team_id AND sf.created_at >= s.submitted_at LIMIT 1) as flagged_reason
    FROM submissions s
    JOIN challenges c ON s.challenge_id = c.id
    JOIN teams t ON s.team_id = t.id
    ORDER BY s.submitted_at DESC
    LIMIT 20
  `).all();
  res.json(subs);
});

module.exports = router;
