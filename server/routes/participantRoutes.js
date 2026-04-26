const express = require('express');
const db = require('../config/db');

const router = express.Router();

// GET active challenges (excluding flags)
router.get('/challenges', (req, res) => {
  const challenges = db.prepare('SELECT id, title, description, points, category, environment_url, flags, difficulty, timer_duration FROM challenges WHERE is_active = 1').all();
  
  if (req.user && req.user.teamId) {
    // get solved challenges and attempt counts
    const solved = db.prepare('SELECT challenge_id FROM submissions WHERE team_id = ? AND is_correct = 1').all(req.user.teamId);
    const solvedIds = solved.map(s => s.challenge_id);
    
    const attempts = db.prepare('SELECT challenge_id, COUNT(*) as cnt FROM submissions WHERE team_id = ? GROUP BY challenge_id').all(req.user.teamId);
    const attemptsMap = attempts.reduce((acc, a) => ({ ...acc, [a.challenge_id]: a.cnt }), {});

    const timers = db.prepare('SELECT challenge_id, started_at FROM challenge_timers WHERE team_id = ?').all(req.user.teamId);
    const timersMap = timers.reduce((acc, t) => ({ ...acc, [t.challenge_id]: t.started_at }), {});
    
    const mapped = challenges.map(c => {
       const validFlagsCount = c.flags.split('\\n').filter(f => f.trim() !== '').length;
       const maxAttempts = validFlagsCount * 3;
       const usedAttempts = attemptsMap[c.id] || 0;
       
       let isLocked = usedAttempts >= maxAttempts;
       const startedAt = timersMap[c.id];
       let timeRemaining = null;

       if (startedAt) {
           const limitMs = c.timer_duration * 60000;
           const startedDate = new Date(startedAt.replace(' ', 'T') + 'Z');
           const elapsed = Date.now() - startedDate.getTime();
           if (elapsed >= limitMs) {
               isLocked = true;
               timeRemaining = 0;
           } else {
               timeRemaining = limitMs - elapsed;
           }
       }

       return {
         id: c.id, title: c.title, description: c.description, points: c.points, category: c.category, environment_url: c.environment_url,
         difficulty: c.difficulty, timer_duration: c.timer_duration,
         solved: solvedIds.includes(c.id),
         usedAttempts,
         maxAttempts,
         started_at: startedAt || null,
         timeRemaining,
         isLocked
       };
    });
    return res.json(mapped);
  }
  
  res.json(challenges.map(c => ({ id: c.id, title: c.title, description: c.description, points: c.points, category: c.category, environment_url: c.environment_url, difficulty: c.difficulty, timer_duration: c.timer_duration })));
});

// GET Current team details
router.get('/teams/me', (req, res) => {
  if (!req.user.teamId) {
    return res.status(404).json({ error: 'No team assigned' });
  }
  const team = db.prepare('SELECT * FROM teams WHERE id = ?').get(req.user.teamId);
  const members = db.prepare('SELECT member_name, email FROM team_members WHERE team_id = ?').all(team.id);
  const solved = db.prepare('SELECT c.title, c.points, s.submitted_at FROM submissions s JOIN challenges c ON s.challenge_id = c.id WHERE s.team_id = ? AND s.is_correct = 1').all(team.id);
  
  res.json({ ...team, members, solved });
});

// POST Start Timer
router.post('/challenges/:id/start', (req, res) => {
   if (!req.user.teamId) return res.status(403).json({ error: 'Team assignment missing.'});
   const challengeId = req.params.id;
   const teamId = req.user.teamId;

   const challenge = db.prepare('SELECT id FROM challenges WHERE id = ? AND is_active = 1').get(challengeId);
   if (!challenge) return res.status(404).json({ error: 'Challenge not found' });

   try {
      db.prepare('INSERT INTO challenge_timers (team_id, challenge_id) VALUES (?, ?)').run(teamId, challengeId);
      res.json({ message: 'Timer started' });
   } catch (e) {
      if (e.message.includes('UNIQUE constraint failed')) {
         res.json({ message: 'Timer already running' });
      } else {
         res.status(500).json({ error: 'Database error' });
      }
   }
});

// POST Submitting a flag
router.post('/challenges/:id/submit', (req, res) => {
  if (!req.user.teamId) {
    return res.status(403).json({ error: 'You must be part of an assigned team to submit flags' });
  }

  const challengeId = req.params.id;
  const { flag } = req.body;
  const teamId = req.user.teamId;
  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
  const userAgent = req.headers['user-agent'] || 'Unknown';

  if (!flag || typeof flag !== 'string') {
    return res.status(400).json({ error: 'Flag is required' });
  }

  const challenge = db.prepare('SELECT * FROM challenges WHERE id = ? AND is_active = 1').get(challengeId);
  if (!challenge) {
    return res.status(404).json({ error: 'Challenge not found or inactive' });
  }

  // TIMER-BASED LIMIT CHECK
  const timer = db.prepare('SELECT started_at FROM challenge_timers WHERE team_id = ? AND challenge_id = ?').get(teamId, challengeId);
  if (timer) {
     const startedDate = new Date(timer.started_at.replace(' ', 'T') + 'Z');
     const elapsed = Date.now() - startedDate.getTime();
     if (elapsed >= (challenge.timer_duration * 60000)) {
         return res.status(403).json({ error: 'Time has expired for this challenge.' });
     }
  } else {
     return res.status(403).json({ error: 'You have not started this challenge timer yet.' });
  }

  // ATTEMPT-BASED LIMIT CHECK
  const validFlags = challenge.flags.split('\\n').map(f => f.trim().toLowerCase()).filter(f => f !== '');
  const maxAttempts = validFlags.length * 3;

  const attemptsInfo = db.prepare('SELECT COUNT(*) as cnt FROM submissions WHERE team_id = ? AND challenge_id = ?').get(teamId, challengeId);
  if (attemptsInfo.cnt >= maxAttempts) {
     return res.status(429).json({ error: `Max attempts reached. Allowed limits: ${maxAttempts}` });
  }

  // Already solved?
  const solvedState = db.prepare('SELECT id FROM submissions WHERE team_id = ? AND challenge_id = ? AND is_correct = 1').get(teamId, challengeId);
  if (solvedState) {
    return res.status(400).json({ error: 'Challenge already solved by your team' });
  }

  const submittedFlagTrimmed = flag.trim();
  const isCorrect = validFlags.includes(submittedFlagTrimmed.toLowerCase());

  // Insert submission
  db.prepare('INSERT INTO submissions (team_id, challenge_id, submitted_flag, is_correct, ip_address, user_agent, member_id) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(teamId, challengeId, submittedFlagTrimmed, isCorrect ? 1 : 0, ip, userAgent, req.user.memberId);

  if (isCorrect) {
    // update score
    db.prepare('UPDATE teams SET score = score + ? WHERE id = ?').run(challenge.points, teamId);
    
    // Log Audit
    db.prepare('INSERT INTO audit_logs (actor, action, details, ip_address) VALUES (?, ?, ?, ?)')
      .run(req.user.userId.toString(), 'FLAG_SOLVED', JSON.stringify({ teamId, challengeId, pointsEarned: challenge.points }), ip);

    // ANTI CHEAT LOGIC ---
    runAntiCheatChecks(teamId, challengeId, submittedFlagTrimmed, ip, userAgent, challenge.created_at);
    // --------------------

    return res.json({ correct: true, message: 'Correct flag!', points_earned: challenge.points });
  } else {
    // Check if new attempt limit breached
    const newCount = attemptsInfo.cnt + 1;
    if (newCount >= maxAttempts) {
       // Insert MAX_ATTEMPTS_REACHED alert
       const exists = db.prepare("SELECT id FROM suspicious_flags WHERE team_id=? AND reason='MAX_ATTEMPTS' AND details LIKE ?").get(teamId, `%"challengeId":"${challengeId}"%`);
       if (!exists) {
           db.prepare('INSERT INTO suspicious_flags (team_id, reason, details) VALUES (?, ?, ?)')
             .run(teamId, 'MAX_ATTEMPTS', JSON.stringify({ challengeId: String(challengeId), attempts: newCount }));
       }
       return res.status(429).json({ error: `Max attempts (${maxAttempts}) reached for this challenge.` });
    }
    
    return res.json({ correct: false, message: `Incorrect flag. (${newCount}/${maxAttempts} attempts)` });
  }
});

function runAntiCheatChecks(teamId, challengeId, submittedFlag, ip, userAgent, challengeCreatedAt) {
  const reasonDetails = {};
  
  // 1. Fast solve check
  const challengeTimeMs = new Date(challengeCreatedAt).getTime();
  const solveTimeMs = new Date().getTime();
  if ((solveTimeMs - challengeTimeMs) < 120000) {
    db.prepare('INSERT INTO suspicious_flags (team_id, reason, details) VALUES (?, ?, ?)')
      .run(teamId, 'FAST_SOLVE', JSON.stringify({ solveTimeSeconds: (solveTimeMs - challengeTimeMs) / 1000 }));
  }

  // 2. Shared flag check (same flag submitted by another team recently)
  const shared = db.prepare(`SELECT team_id FROM submissions 
                             WHERE challenge_id = ? AND submitted_flag = ? AND team_id != ? 
                             AND (strftime('%s','now') - strftime('%s', submitted_at)) < 60`)
                 .get(challengeId, submittedFlag, teamId);
  if (shared) {
    db.prepare('INSERT INTO suspicious_flags (team_id, reason, details) VALUES (?, ?, ?)')
      .run(teamId, 'FLAG_SHARE', JSON.stringify({ sharedWithTeam: shared.team_id }));
      db.prepare('INSERT INTO suspicious_flags (team_id, reason, details) VALUES (?, ?, ?)')
      .run(shared.team_id, 'FLAG_SHARE', JSON.stringify({ sharedWithTeam: teamId }));
  }

  // 3. AI User-Agent check
  const aiKeywords = ['GPT', 'OpenAI', 'Claude', 'Copilot', 'Gemini', 'Deepseek', 'Perplexity', 'Merlin', 'Monica', 'Sider', 'AI/', 'LLM'];
  if (aiKeywords.some(kw => userAgent.toLowerCase().includes(kw.toLowerCase()))) {
    db.prepare('INSERT INTO suspicious_flags (team_id, reason, details) VALUES (?, ?, ?)')
      .run(teamId, 'AI_USERAGENT', JSON.stringify({ userAgent }));
  }

  // 4. Duplicate IP
  const dupIp = db.prepare('SELECT DISTINCT team_id FROM submissions WHERE ip_address = ? AND team_id != ?').get(ip, teamId);
  if (dupIp) {
    db.prepare('INSERT INTO suspicious_flags (team_id, reason, details) VALUES (?, ?, ?)')
      .run(teamId, 'DUPLICATE_IP', JSON.stringify({ ip, sharedWithTeam: dupIp.team_id }));
  }
}

module.exports = router;
