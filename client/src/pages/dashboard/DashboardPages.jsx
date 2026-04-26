import React, { useEffect, useState } from 'react';
import api from '../../api/axios';
import { Card, Badge, Button, Input, Modal } from '../../components/UI';
import { useAuth } from '../../context/AuthContext';
import { Flag, Shield, Trophy, Target, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';

export const ParticipantDashboard = () => {
  const { teamId } = useAuth();
  const [team, setTeam] = useState(null);
  
  useEffect(() => {
    if(teamId) {
       api.get('/teams/me').then(res => setTeam(res.data)).catch(console.error);
    }
  }, [teamId]);

  if (!teamId) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center">
        <Shield size={64} className="text-warning mb-4" />
        <h2 className="text-2xl font-mono text-warning">AWAITING ASSIGNMENT</h2>
        <p className="text-textMuted mt-2 max-w-md">
          Your team has been registered but is waiting for an Admin to assign a Team ID. You cannot participate in challenges until a Team ID is assigned.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-2xl font-mono text-primary flex items-center gap-3">
        <Target size={28} /> DASHBOARD
      </h1>
      
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="p-6 col-span-1 md:col-span-2">
          <h3 className="text-textMuted text-sm font-mono mb-1">TEAM STATUS</h3>
          <div className="text-3xl text-primary font-bold">{team?.team_name || 'Loading...'}</div>
          <div className="mt-4 flex gap-2">
            <Badge variant="primary">ID: {team?.team_id}</Badge>
            <Badge>{team?.members?.length || 0} MEMBERS</Badge>
          </div>
        </Card>
        <Card className="p-6">
          <h3 className="text-textMuted text-sm font-mono mb-1">TOTAL SCORE</h3>
          <div className="text-4xl text-primary font-bold">{team?.score || 0} <span className="text-lg text-textMuted font-normal">pts</span></div>
        </Card>
        <Card className="p-6">
          <h3 className="text-textMuted text-sm font-mono mb-1">SOLVED</h3>
          <div className="text-4xl text-secondary font-bold">{team?.solved?.length || 0}</div>
        </Card>
      </div>

      <Card className="p-6 border-secondary">
        <h3 className="font-mono text-secondary text-lg mb-4">LATEST SOLVES</h3>
        {team?.solved?.length > 0 ? (
           <ul className="flex flex-col gap-3">
             {team.solved.slice(0, 5).map((s,i) => (
                <li key={i} className="flex justify-between items-center bg-surfaceHover p-3 rounded">
                  <span className="font-mono">{s.title}</span>
                  <div className="flex gap-4">
                     <Badge variant="primary">+{s.points}</Badge>
                     <span className="text-sm text-textMuted">{new Date(s.submitted_at).toLocaleTimeString()}</span>
                  </div>
                </li>
             ))}
           </ul>
        ) : (
          <p className="text-textMuted italic">No challenges solved yet. Time to hack!</p>
        )}
      </Card>
    </div>
  );
};

export const ChallengesList = () => {
  const [challenges, setChallenges] = useState([]);
  const [selected, setSelected] = useState(null);
  const [flag, setFlag] = useState('');
  const [now, setNow] = useState(Date.now());
  const { teamId } = useAuth();
  
  useEffect(() => {
    let interval;
    if (selected?.started_at && !selected?.isLocked) {
        interval = setInterval(() => setNow(Date.now()), 1000);
    }
    return () => clearInterval(interval);
  }, [selected]);

  useEffect(() => {
    api.get('/challenges').then(res => setChallenges(res.data)).catch(console.error);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post(`/challenges/${selected.id}/submit`, { flag });
      if (res.data.correct) {
         toast.success(res.data.message);
         const latest = await api.get('/challenges');
         setChallenges(latest.data);
         setSelected(null);
         setFlag('');
      } else {
         toast.error(res.data.message);
         const latest = await api.get('/challenges');
         setChallenges(latest.data);
         setSelected(latest.data.find(c => c.id === selected.id));
      }
    } catch(err) {
      toast.error(err.response?.data?.error || 'Submission failed');
      const latest = await api.get('/challenges');
      setChallenges(latest.data);
      setSelected(latest.data.find(c => c.id === selected.id));
    }
  };

  const getCategoryColor = (cat) => {
    switch(cat?.toLowerCase()) {
      case 'web': return 'secondary';
      case 'crypto': return 'primary';
      case 'forensics': return 'warning';
      case 'osint': return 'danger';
      default: return 'muted';
    }
  };

  const handleView = async (c) => {
      if (!c.started_at && !c.solved) {
          if (!window.confirm(`This challenge has a ${c.timer_duration}m timer. The timer will start once you proceed. Do you want to enter the challenge?`)) {
              return;
          }
          try {
              await api.post(`/challenges/${c.id}/start`);
              const latest = await api.get('/challenges');
              setChallenges(latest.data);
              setSelected(latest.data.find(ch => ch.id === c.id));
              return;
          } catch(e) {
              toast.error(e.response?.data?.error || 'Failed to start timer');
              return;
          }
      }
      setSelected(c);
  };

  if(!teamId) return <div className="p-8 text-warning font-mono text-center">Team ID pending. Contact Admin.</div>;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-mono text-primary flex items-center gap-3">
        <Flag size={28} /> ACTIVE CHALLENGES
      </h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-4">
        {challenges.map(c => (
          <Card key={c.id} className="p-5 flex flex-col gap-4 cursor-pointer hover:-translate-y-1 transition-transform" glowing={c.solved}>
            <div className="flex justify-between items-start">
              <div className="flex gap-2">
                 <Badge variant={getCategoryColor(c.category)}>{c.category?.toUpperCase() || 'MISC'}</Badge>
                 <Badge variant={c.difficulty === 'Hard' ? 'danger' : c.difficulty === 'Medium' ? 'warning' : 'primary'}>{c.difficulty?.toUpperCase() || 'EASY'}</Badge>
              </div>
              <div className="text-primary font-mono font-bold text-lg">{c.points} pts</div>
            </div>
            <h3 className="font-bold text-xl">{c.title}</h3>
            <div className="mt-auto pt-4 flex justify-between items-center border-t border-border">
              {c.solved ? (
                 <Badge variant="primary">SOLVED</Badge>
              ) : c.isLocked ? (
                 <Badge variant="danger">LOCKED</Badge>
              ) : (
                 <Badge variant="muted">OPEN</Badge>
              )}
              <Button onClick={() => handleView(c)} variant="ghost" className="px-2 py-1">View <ArrowRight size={14}/></Button>
            </div>
          </Card>
        ))}
      </div>

      <Modal isOpen={!!selected} onClose={() => { setSelected(null); setFlag(''); }} title={selected?.title}>
        <div className="flex flex-col gap-6">
           <div className="flex gap-2">
             <Badge variant={getCategoryColor(selected?.category)}>{selected?.category}</Badge>
             <Badge variant={selected?.difficulty === 'Hard' ? 'danger' : selected?.difficulty === 'Medium' ? 'warning' : 'primary'}>{selected?.difficulty}</Badge>
             <Badge variant="primary">{selected?.points} Points</Badge>
           </div>
           
           <div className="text-textPrimary leading-relaxed whitespace-pre-wrap font-sans bg-surfaceHover p-4 rounded border border-border/50">
             {selected?.description}
           </div>

           <div className="flex justify-between items-center bg-background p-3 border border-border rounded font-mono text-sm">
              <span className="text-textMuted">Limits</span>
              <div className="flex gap-4">
                 <span>⏱ {
                    (() => {
                        let timeStr = 'Not Started';
                        if (selected?.started_at) {
                            const limit = selected.timer_duration * 60000;
                            const startedDate = new Date(selected.started_at.replace(' ', 'T') + 'Z');
                            const elapsed = now - startedDate.getTime();
                            const remain = limit - elapsed;
                            if (remain <= 0) {
                                timeStr = '00:00:00';
                            } else {
                                const h = Math.floor(remain / 3600000).toString().padStart(2, '0');
                                const m = Math.floor((remain % 3600000) / 60000).toString().padStart(2, '0');
                                const s = Math.floor((remain % 60000) / 1000).toString().padStart(2, '0');
                                timeStr = `${h}:${m}:${s}`;
                            }
                        }
                        return timeStr;
                    })()
                 }</span>
                 <span><Target size={14} className="inline mr-1" />{selected?.usedAttempts || 0} / {selected?.maxAttempts || 0}</span>
                 {selected?.isLocked && <Badge variant="danger">MAXED</Badge>}
                 {(!selected?.isLocked && selected?.started_at && (now - new Date(selected?.started_at.replace(' ', 'T') + 'Z').getTime() >= selected?.timer_duration * 60000)) && <Badge variant="danger">EXPIRED</Badge>}
              </div>
           </div>

           {selected?.environment_url && (!selected.isLocked && (!selected.started_at || (now - new Date(selected.started_at.replace(' ', 'T') + 'Z').getTime() < selected.timer_duration * 60000))) && (
             <div className="pt-2">
               <a href={selected.environment_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 border border-primary text-primary px-4 py-2 hover:bg-primary hover:text-surface transition-colors font-mono rounded">
                 Open Environment <ArrowRight size={16} />
               </a>
             </div>
           )}
           {(selected?.isLocked || (selected?.started_at && now - new Date(selected?.started_at.replace(' ', 'T') + 'Z').getTime() >= selected?.timer_duration * 60000)) && selected?.environment_url && (
              <div className="pt-2 text-textMuted font-mono text-sm line-through">
                 Environment Locked
              </div>
           )}

           <div className="border-t border-border pt-6 mt-2">
             {selected?.solved ? (
                <div className="bg-primary/20 text-primary border border-primary p-4 text-center font-mono rounded flex items-center justify-center gap-2">
                   <Target /> ALREADY SOLVED
                </div>
             ) : (selected?.isLocked || (selected?.started_at && now - new Date(selected?.started_at.replace(' ', 'T') + 'Z').getTime() >= selected?.timer_duration * 60000)) ? (
                <div className="bg-danger/10 text-danger border border-danger p-4 text-center font-mono rounded flex items-center justify-center gap-2">
                   <Target /> CHALLENGE LOCKED (TIME / ATTEMPTS)
                </div>
             ) : (
                <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                  <Input 
                    placeholder="flag{...}" 
                    value={flag} 
                    onChange={e => setFlag(e.target.value)} 
                    required 
                  />
                  <Button type="submit" variant="primary">SUBMIT FLAG</Button>
                </form>
             )}
           </div>
        </div>
      </Modal>
    </div>
  );
};

export const TeamProfile = () => {
  const [team, setTeam] = useState(null);
  
  useEffect(() => {
    api.get('/teams/me').then(res => setTeam(res.data)).catch(console.error);
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <Card className="p-8 max-w-3xl">
         <h1 className="text-3xl font-mono text-primary font-bold mb-2">{team?.team_name}</h1>
         <Badge variant="primary">Team ID: {team?.team_id || 'PENDING'}</Badge>
         
         <div className="mt-8 border-t border-border pt-6">
           <h3 className="font-mono text-textMuted mb-4">ROSTER</h3>
           <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             {team?.members?.map((m, i) => (
                <div key={i} className="bg-surfaceHover p-4 rounded flex flex-col gap-1 border border-border">
                  <span className="font-bold">{m.member_name}</span>
                  <span className="text-sm font-mono text-textMuted">{m.email}</span>
                </div>
             ))}
           </div>
         </div>
      </Card>
    </div>
  );
};
