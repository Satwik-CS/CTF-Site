import React, { useEffect, useState } from 'react';
import api from '../../api/axios';
import { Card, Badge } from '../../components/UI';
import { Trophy, RefreshCcw } from 'lucide-react';
import { Link } from 'react-router-dom';

export const Scoreboard = () => {
  const [teams, setTeams] = useState([]);
  const [lastRefresh, setLastRefresh] = useState(new Date());

  const fetchScores = async () => {
    try {
      const res = await api.get('/scoreboard');
      setTeams(res.data);
      setLastRefresh(new Date());
    } catch(e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchScores();
    const interval = setInterval(fetchScores, 30000); // 30s auto-refresh
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen p-8 relative">
      <div className="max-w-5xl mx-auto relative z-10 flex flex-col gap-6">
        <div className="flex justify-between items-end">
          <div>
            <h1 className="text-3xl font-mono text-primary flex items-center gap-3">
              <Trophy size={32} /> LIVE SCOREBOARD
            </h1>
            <p className="text-textMuted font-mono mt-2 flex items-center gap-2">
              <RefreshCcw size={14} className="animate-spin-slow" /> 
              Last updated: {lastRefresh.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata'})} IST
            </p>
          </div>
          <Link to="/login" className="text-primary font-mono hover:underline text-sm">
             [RETURN TO LOGIN]
          </Link>
        </div>

        <Card className="p-0 overflow-hidden">
          <table className="w-full text-left font-mono text-sm border-collapse">
            <thead>
              <tr className="bg-surfaceHover border-b border-border">
                <th className="p-4 text-textMuted">RANK</th>
                <th className="p-4 text-textMuted">TEAM ID</th>
                <th className="p-4 text-textMuted">TEAM NAME</th>
                <th className="p-4 text-primary text-right">SCORE</th>
                <th className="p-4 text-secondary text-right">SOLVED</th>
              </tr>
            </thead>
            <tbody>
              {teams.length === 0 ? (
                 <tr><td colSpan="5" className="p-8 text-center text-textMuted">No scores recorded yet.</td></tr>
              ) : teams.map((team, index) => {
                const rank = index + 1;
                let rowStyle = "border-b border-border/50 hover:bg-surfaceHover/50 transition-colors";
                let rankFlair = "";
                
                if (rank === 1) { rowStyle += " bg-yellow-900/10"; rankFlair = "text-yellow-400 font-bold"; }
                if (rank === 2) { rowStyle += " bg-gray-400/10"; rankFlair = "text-gray-300 font-bold"; }
                if (rank === 3) { rowStyle += " bg-orange-900/10"; rankFlair = "text-orange-400 font-bold"; }

                return (
                  <tr key={team.team_id} className={rowStyle}>
                    <td className={`p-4 ${rankFlair}`}>#{rank}</td>
                    <td className="p-4"><Badge>{team.team_id}</Badge></td>
                    <td className={`p-4 font-bold ${rank <= 3 ? 'text-textPrimary' : 'text-textPrimary'}`}>{team.team_name}</td>
                    <td className="p-4 text-right font-bold text-primary">{team.score}</td>
                    <td className="p-4 text-right text-secondary">{team.solved_count}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      </div>
    </div>
  );
}
