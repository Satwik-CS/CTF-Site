import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/axios';
import { Terminal, Shield, User } from 'lucide-react';
import { Card, Input, Button } from '../../components/UI';
import toast from 'react-hot-toast';

export const Login = () => {
  const [activeTab, setActiveTab] = useState('participant');
  
  // Admin fields
  const [username, setUsername] = useState('');
  
  // Participant fields
  const [teamsList, setTeamsList] = useState([]);
  const [selectedTeamId, setSelectedTeamId] = useState('');
  const [selectedMemberId, setSelectedMemberId] = useState('');
  
  // Shared
  const [password, setPassword] = useState('');
  
  const { login } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
     api.get('/auth/teams-list')
        .then(res => setTeamsList(res.data))
        .catch(err => console.error("Failed to fetch teams", err));
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      let payload = {};
      if (activeTab === 'admin') {
         payload = { username, password };
      } else {
         if (!selectedTeamId || !selectedMemberId) return toast.error('Check team and member selections.');
         payload = { team_id: selectedTeamId, member_id: selectedMemberId, password };
      }

      const role = await login(payload);
      toast.success('Access Granted.', { style: { background: '#0a0e1a', color: '#00ff88', border: '1px solid #00ff88' }});
      if (role === 'admin' || role === 'superadmin') {
        navigate('/admin');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Access Denied.', { 
        style: { background: '#0a0e1a', color: '#ef4444', border: '1px solid #ef4444' }
      });
    }
  };

  const selectedTeam = teamsList.find(t => String(t.id) === String(selectedTeamId));

  return (
    <div className="min-h-screen flex items-center justify-center relative p-4">
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e2d40_1px,transparent_1px),linear-gradient(to_bottom,#1e2d40_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-20 pointer-events-none"></div>

      <div className="w-full max-w-md z-10 flex flex-col gap-8">
        <div className="text-center">
          <Terminal size={48} className="mx-auto text-primary mb-4" />
          <h1 className="text-4xl font-mono font-bold text-primary tracking-wider glow-text">HACK-ERA</h1>
          <p className="text-textMuted font-mono mt-2">CAPTURE THE FLAG</p>
        </div>

        <Card className="p-6">
          <div className="flex border-b border-border mb-6">
             <button 
                type="button"
                onClick={() => { setActiveTab('participant'); setPassword(''); }}
                className={`flex-1 py-3 font-mono text-sm flex items-center justify-center gap-2 border-b-2 transition-colors ${activeTab === 'participant' ? 'border-primary text-primary' : 'border-transparent text-textMuted hover:text-textPrimary'}`}
             >
                <User size={16} /> PARTICIPANT
             </button>
             <button 
                type="button"
                onClick={() => { setActiveTab('admin'); setPassword(''); }}
                className={`flex-1 py-3 font-mono text-sm flex items-center justify-center gap-2 border-b-2 transition-colors ${activeTab === 'admin' ? 'border-danger text-danger' : 'border-transparent text-textMuted hover:text-textPrimary'}`}
             >
                <Shield size={16} /> ADMIN
             </button>
          </div>

          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            
            {activeTab === 'admin' ? (
                <>
                  <Input 
                    label="ADMIN USERNAME" 
                    value={username} 
                    onChange={e => setUsername(e.target.value)} 
                    placeholder="admin_user"
                    required
                  />
                </>
            ) : (
                <>
                  <div className="flex flex-col gap-1">
                      <label className="text-sm font-mono text-textMuted focus-within:text-primary">TEAM</label>
                      <select 
                         className="terminal-input bg-surface border border-border text-textPrimary px-4 py-2 font-mono outline-none" 
                         value={selectedTeamId} 
                         onChange={e => { setSelectedTeamId(e.target.value); setSelectedMemberId(''); }} 
                         required
                      >
                         <option value="">-- SELECT TEAM --</option>
                         {teamsList.map(t => (
                            <option key={t.id} value={t.id}>{t.team_name}</option>
                         ))}
                      </select>
                  </div>

                  {selectedTeam && (
                      <div className="flex flex-col gap-1 mt-2">
                          <label className="text-sm font-mono text-textMuted focus-within:text-primary">YOUR MEMBER NAME</label>
                          <select 
                             className="terminal-input bg-surface border border-border text-textPrimary px-4 py-2 font-mono outline-none" 
                             value={selectedMemberId} 
                             onChange={e => setSelectedMemberId(e.target.value)} 
                             required
                          >
                             <option value="">-- SELECT MEMBER --</option>
                             {selectedTeam.members.map(m => (
                                <option key={m.id} value={m.id}>{m.member_name}</option>
                             ))}
                          </select>
                      </div>
                  )}
                </>
            )}

            <div className="mt-2 text-left">
                <Input 
                  label={activeTab === 'admin' ? "ADMIN PASSWORD" : "TEAM PASSWORD"}
                  type="password" 
                  value={password} 
                  onChange={e => setPassword(e.target.value)} 
                  placeholder="••••••••"
                  required
                />
            </div>
            
            <Button type="submit" variant={activeTab === 'admin' ? 'danger' : 'primary'} className="mt-2 text-lg py-3">
              INITIALIZE CONNECTION
            </Button>
          </form>

          {activeTab === 'participant' && (
            <div className="mt-6 text-center text-sm font-mono text-textMuted">
              No team yet? <Link to="/register" className="text-primary hover:underline" style={{zIndex: 20, position:'relative'}}>Register Team</Link>
            </div>
          )}
        </Card>

        <div className="text-center font-mono text-xs text-textMuted opacity-50 mt-8">
          Powered by Secure Sphere
        </div>
      </div>
    </div>
  );
};
