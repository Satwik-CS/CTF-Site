const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { JWT_SECRET, verifyJWT } = require('../middleware/auth');

const router = express.Router();

router.get('/teams-list', (req, res) => {
    try {
       const teams = db.prepare('SELECT id, team_name FROM teams').all();
       const members = db.prepare('SELECT id, team_id, member_name FROM team_members').all();
       const mapped = teams.map(t => ({
           id: t.id,
           team_name: t.team_name,
           members: members.filter(m => m.team_id === t.id)
       }));
       res.json(mapped);
    } catch (e) {
       res.status(500).json({ error: 'Failed to fetch teams' });
    }
});

router.post('/login', (req, res) => {
  const { username, password, team_id, member_id } = req.body;

  if (!password) {
      return res.status(400).json({ error: 'Password required' });
  }

  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;

  // ADMIN LOGIN PATH
  if (username) {
      const user = db.prepare('SELECT * FROM users WHERE username = ? AND is_deleted = 0').get(username);
      if (!user || !bcrypt.compareSync(password, user.password_hash)) {
        return res.status(401).json({ error: 'Invalid admin credentials' });
      }
      if (user.status === 'suspended') return res.status(403).json({ error: 'Account suspended' });

      const token = jwt.sign({ userId: user.id, role: user.role, teamId: null, memberId: null }, JWT_SECRET, { expiresIn: '24h' });
      db.prepare('INSERT INTO active_sessions (user_id, token, ip_address) VALUES (?, ?, ?)').run(user.id, token, ip);
      db.prepare('INSERT INTO audit_logs (actor, action, details, ip_address) VALUES (?, ?, ?, ?)').run(user.username, 'LOGIN', JSON.stringify({ role: user.role }), ip);
      return res.json({ token, role: user.role, teamId: null });
  }

  // PARTICIPANT LOGIN PATH
  if (team_id && member_id) {
      // Find the team's underlying user account via the team leader
      const leaderMember = db.prepare('SELECT user_id FROM team_members WHERE team_id = ? AND user_id IS NOT NULL').get(team_id);
      if (!leaderMember) return res.status(404).json({ error: 'Team data corrupt' });

      const user = db.prepare('SELECT * FROM users WHERE id = ? AND is_deleted = 0').get(leaderMember.user_id);
      if (!user || !bcrypt.compareSync(password, user.password_hash)) {
        return res.status(401).json({ error: 'Invalid team password' });
      }
      if (user.status === 'suspended') return res.status(403).json({ error: 'Team is suspended' });

      const t = db.prepare('SELECT team_size FROM teams WHERE id = ?').get(team_id);
      const teamSize = t ? (t.team_size || 1) : 1;

      // CONCURRENT LOGIN CHECK
      const activeSessionsCount = db.prepare(`SELECT COUNT(*) as cnt FROM active_sessions WHERE user_id = ? AND (strftime('%s','now') - strftime('%s', last_seen)) < 300`).get(user.id).cnt;
      
      if (activeSessionsCount >= teamSize) {
         db.prepare('INSERT INTO suspicious_flags (team_id, reason, details) VALUES (?, ?, ?)').run(team_id, 'UNAUTHORIZED_LOGIN', JSON.stringify({ activeSessions: activeSessionsCount, maxAllowed: teamSize, ip, memberAttempt: member_id }));
         return res.status(403).json({ error: 'Team login limit reached (' + teamSize + ' members). Log out from another device.' });
      }

      const token = jwt.sign({ userId: user.id, role: 'participant', teamId: team_id, memberId: member_id }, JWT_SECRET, { expiresIn: '24h' });
      db.prepare('INSERT INTO active_sessions (user_id, token, ip_address, member_id) VALUES (?, ?, ?, ?)').run(user.id, token, ip, member_id);
      
      db.prepare('INSERT INTO audit_logs (actor, action, details, ip_address) VALUES (?, ?, ?, ?)').run(`Member:${member_id}`, 'LOGIN', JSON.stringify({ role: 'participant', team_id }), ip);

      return res.json({ token, role: 'participant', teamId: team_id, memberId: member_id });
  }

  return res.status(400).json({ error: 'Provide username/password or team/member/password' });
});

router.post('/register', (req, res) => {
  const { team_name, team_size, members, password } = req.body;

  if (!team_name || !team_size || !members || members.length === 0 || !password) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  try {
    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
    const userAgent = req.headers['user-agent'] || 'Unknown';

    const username = team_name.replace(/\\s+/g, '_').toLowerCase();
    
    // Check if user exists
    const userExists = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
    if (userExists) {
        return res.status(400).json({ error: 'Team name is already taken (username exists).' });
    }

    const hash = bcrypt.hashSync(password, 10);
    
    let userId;
    let teamIdPending;

    const tx = db.transaction(() => {
      // Create user
      const userRes = db.prepare('INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)').run(username, hash, 'participant');
      userId = userRes.lastInsertRowid;

      // Create team
      const teamRes = db.prepare('INSERT INTO teams (team_name, team_size) VALUES (?, ?)').run(team_name, team_size);
      teamIdPending = teamRes.lastInsertRowid;

      // Add members
      const insertMember = db.prepare('INSERT INTO team_members (team_id, user_id, member_name, email) VALUES (?, ?, ?, ?)');
      members.forEach((m, i) => {
        const isLeader = i === 0 ? userId : null;
        insertMember.run(teamIdPending, isLeader, m.name, m.email);
      });

      // Audit log
      db.prepare('INSERT INTO audit_logs (actor, action, details, ip_address) VALUES (?, ?, ?, ?)').run(username, 'TEAM_REGISTER', JSON.stringify({ team_name, userAgent }), ip);
    });

    tx();
    res.status(201).json({ message: 'Registration complete. Await Team ID assignment from admin.', username });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Registration failed. Try a different team name.' });
  }
});

router.post('/ping', verifyJWT, (req, res) => {
    const token = req.headers.authorization && req.headers.authorization.split(' ')[1];
    if (token) {
        db.prepare("UPDATE active_sessions SET last_seen = CURRENT_TIMESTAMP WHERE token = ?").run(token);
    }
    res.json({ ok: true });
});

router.post('/logout', verifyJWT, (req, res) => {
    const token = req.headers.authorization && req.headers.authorization.split(' ')[1];
    if (token) {
        db.prepare("DELETE FROM active_sessions WHERE token = ?").run(token);
    }
    res.json({ ok: true });
});

module.exports = router;
