const express = require('express');
const db = require('../config/db');

const router = express.Router();

router.get('/scoreboard', (req, res) => {
  // Rank teams by score DESC, then by when they got their last score (simplification: by ID or earliest created)
  const teams = db.prepare(`
    SELECT t.team_id, t.team_name, t.score, 
           (SELECT COUNT(*) FROM submissions s WHERE s.team_id = t.id AND s.is_correct = 1) as solved_count
    FROM teams t
    WHERE t.team_id IS NOT NULL
    ORDER BY t.score DESC, t.id ASC
  `).all();

  res.json(teams);
});

module.exports = router;
