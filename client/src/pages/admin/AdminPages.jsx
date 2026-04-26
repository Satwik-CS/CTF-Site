import React, { useEffect, useState, useRef } from 'react';
import api from '../../api/axios';
import { Card, Badge, Button, Input, Modal } from '../../components/UI';
import { LayoutDashboard, Users, Flag, AlertTriangle, ShieldCheck, FileText, Plus, User, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';

const getSeverity = (reason) => {
    const r = reason?.toUpperCase();
    if (['AI_USERAGENT', 'FLAG_SHARE', 'BRUTE_FORCE', 'UNAUTHORIZED_LOGIN', 'MAX_ATTEMPTS'].includes(r)) return { color: 'danger', label: 'CRITICAL' };
    if (['DUPLICATE_IP', 'FAST_SOLVE'].includes(r)) return { color: 'warning', label: 'WARNING' };
    return { color: 'secondary', label: 'INFO' };
};

export const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [alerts, setAlerts] = useState([]);
  
  useEffect(() => {
    api.get('/admin/stats').then(res => setStats(res.data)).catch(console.error);
    api.get('/admin/suspicious/count').then(res => setAlerts(res.data.latest)).catch(console.error);
  }, []);

  return (
    <div className="flex flex-col lg:flex-row gap-6">
      <div className="flex-1 flex flex-col gap-6">
        <h1 className="text-2xl font-mono text-danger flex items-center gap-3">
          <LayoutDashboard size={28} /> OVERVIEW (ADMIN)
        </h1>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="p-6 border-l-4 border-l-danger">
             <h3 className="text-textMuted font-mono">TOTAL TEAMS</h3>
             <div className="text-3xl text-textPrimary font-bold mt-2">{stats?.totalTeams || 0}</div>
          </Card>
          <Card className="p-6 border-l-4 border-l-primary">
             <h3 className="text-textMuted font-mono">ACTIVE CHALLENGES</h3>
             <div className="text-3xl text-textPrimary font-bold mt-2">{stats?.activeChallenges || 0}</div>
          </Card>
          <Card className="p-6 border-l-4 border-l-secondary">
             <h3 className="text-textMuted font-mono">TOTAL SUBMISSIONS</h3>
             <div className="text-3xl text-textPrimary font-bold mt-2">{stats?.totalSubmissions || 0}</div>
          </Card>
          <Card className="p-6 border-l-4 border-l-warning">
             <h3 className="text-textMuted font-mono">FLAGGED TEAMS</h3>
             <div className="text-3xl text-textPrimary font-bold mt-2">{stats?.flaggedTeams || 0}</div>
          </Card>
        </div>
      </div>

      <div className="w-full lg:w-96 flex flex-col gap-4">
          <h2 className="text-lg font-mono text-danger border-b border-border pb-2">ALERTS PANEL</h2>
          {alerts.length === 0 ? (
             <div className="p-4 border border-primary text-primary bg-primary/10 rounded font-mono text-sm text-center">
                 No suspicious activity detected ✓
             </div>
          ) : (
             alerts.map(a => {
                const sev = getSeverity(a.reason);
                return (
                 <Card key={a.id} className={`p-4 border-l-2 bg-surfaceHover border-l-${sev.color} flex flex-col gap-2`}>
                   <div className="flex justify-between items-start">
                     <span className="font-bold text-sm">{a.team_name} [{a.display_team_id}]</span>
                     <Badge variant={sev.color}>{sev.label}</Badge>
                   </div>
                   <div className="font-mono text-xs text-textMuted">Reason: <span className="text-textPrimary">{a.reason}</span></div>
                   <div className="flex justify-between items-center mt-2">
                      <span className="text-xs text-textMuted">{new Date(a.created_at).toLocaleTimeString()}</span>
                      <Link to="/admin/suspicious" className="text-xs font-mono text-primary hover:underline">Review →</Link>
                   </div>
                 </Card>
             );})
          )}
      </div>
    </div>
  );
};

export const AdminChallenges = () => {
  const [challenges, setChallenges] = useState([]);
  const [isModalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  
  const initialForm = { title: '', description: '', points: 100, category: 'Web', environment_url: '', flags: 'flag{example_1}\\nflag{example_2}', is_active: true, difficulty: 'Easy', timer_duration: 60 };
  const [form, setForm] = useState(initialForm);

  const fetchChalls = () => api.get('/admin/challenges').then(res => setChallenges(res.data));
  useEffect(() => { fetchChalls(); }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/admin/challenges/${editing.id}`, form);
        toast.success('[CHALLENGE UPDATED]');
      } else {
        await api.post('/admin/challenges', form);
        toast.success('[CHALLENGE SAVED]');
      }
      setModalOpen(false);
      fetchChalls();
    } catch(err) { toast.error('Failed to save'); }
  };

  const openNew = () => { setEditing(null); setForm(initialForm); setModalOpen(true); };
  const openEdit = (c) => { setEditing(c); setForm({ ...c, is_active: c.is_active === 1 }); setModalOpen(true); };

  return (
    <div className="flex flex-col gap-6">
       <div className="flex justify-between items-center">
         <h1 className="text-2xl font-mono text-danger flex items-center gap-3"><Flag size={28} /> CHALLENGES MGMT</h1>
         <Button onClick={openNew} variant="primary">NEW CHALLENGE</Button>
       </div>

       <Card className="p-0 overflow-hidden overflow-x-auto">
         <table className="w-full text-left font-mono text-sm border-collapse">
             <thead>
              <tr className="bg-surfaceHover border-b border-border">
                <th className="p-4 text-textMuted">TITLE</th>
                <th className="p-4 text-textMuted">CATEGORY</th>
                <th className="p-4 text-textMuted">DIFFICULTY</th>
                <th className="p-4 text-textMuted">POINTS</th>
                <th className="p-4 text-textMuted">STATUS</th>
                <th className="p-4 text-textMuted">SUBS</th>
                <th className="p-4 text-right text-textMuted">ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {challenges.map(c => (
                <tr key={c.id} className="border-b border-border/50 hover:bg-surfaceHover/50">
                   <td className="p-4 font-bold">{c.title}</td>
                   <td className="p-4"><Badge>{c.category}</Badge></td>
                   <td className="p-4"><Badge variant={c.difficulty === 'Hard' ? 'danger' : c.difficulty === 'Medium' ? 'warning' : 'primary'}>{c.difficulty}</Badge> <span className="text-textMuted text-xs ml-1">{c.timer_duration}m</span></td>
                   <td className="p-4 text-primary">{c.points}</td>
                   <td className="p-4">{c.is_active ? <Badge variant="primary">ACTIVE</Badge> : <Badge variant="muted">INACTIVE</Badge>}</td>
                   <td className="p-4">{c.submissions_count}</td>
                   <td className="p-4 text-right"><Button variant="ghost" onClick={() => openEdit(c)}>EDIT</Button></td>
                </tr>
              ))}
            </tbody>
         </table>
       </Card>

       <Modal isOpen={isModalOpen} onClose={() => setModalOpen(false)} title={editing ? "EDIT CHALLENGE" : "NEW CHALLENGE"}>
          <form onSubmit={handleSave} className="flex flex-col gap-4">
             <Input label="Title" value={form.title} onChange={e=>setForm({...form, title: e.target.value})} required/>
             <div className="flex flex-col gap-1 mb-4">
                <label className="text-sm text-textMuted font-mono group-focus-within:text-primary">Description</label>
                <textarea className="terminal-input h-32 pl-4" value={form.description} onChange={e=>setForm({...form, description: e.target.value})} required></textarea>
             </div>
             <div className="grid grid-cols-2 gap-4">
                <Input label="Points" type="number" value={form.points} onChange={e=>setForm({...form, points: Number(e.target.value)})} required/>
                <div className="flex flex-col gap-1 mb-4">
                  <label className="text-sm text-textMuted font-mono">Category</label>
                  <select className="terminal-input pl-4 bg-background" value={form.category} onChange={e=>setForm({...form, category: e.target.value})}>
                     {['Web', 'Crypto', 'Forensics', 'OSINT', 'Pwn', 'Misc'].map(cat => <option key={cat} value={cat}>{cat}</option>)}
                  </select>
                </div>
             </div>
             <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1 mb-4">
                  <label className="text-sm text-textMuted font-mono">Difficulty</label>
                  <select className="terminal-input pl-4 bg-background" value={form.difficulty} onChange={e=>setForm({...form, difficulty: e.target.value})}>
                     {['Easy', 'Medium', 'Hard'].map(diff => <option key={diff} value={diff}>{diff}</option>)}
                  </select>
                </div>
                <Input label="Timer (Minutes)" type="number" value={form.timer_duration} onChange={e=>setForm({...form, timer_duration: Number(e.target.value)})} required/>
             </div>
             <Input label="Challenge Environment URL" value={form.environment_url || ''} onChange={e=>setForm({...form, environment_url: e.target.value})} />
             <div className="flex flex-col gap-1 mb-4">
                <label className="text-sm text-textMuted font-mono group-focus-within:text-primary">Valid Flags (one per line)</label>
                <textarea className="terminal-input h-24 pl-4 font-mono text-secondary" placeholder="flag{example_1}&#10;flag{example_2}" value={form.flags} onChange={e=>setForm({...form, flags: e.target.value})} required></textarea>
             </div>
             <div className="flex items-center gap-2 mb-4">
                <input type="checkbox" id="is_active" checked={form.is_active} onChange={e=>setForm({...form, is_active: e.target.checked})} className="w-4 h-4 accent-primary" />
                <label htmlFor="is_active" className="font-mono cursor-pointer">Active (Visible to Participants)</label>
             </div>
             <Button type="submit" variant="primary">SAVE CHALLENGE</Button>
          </form>
       </Modal>
    </div>
  );
}

export const AdminTeams = () => {
  const [teams, setTeams] = useState([]);
  const [selected, setSelected] = useState(null);
  const [viewMode, setViewMode] = useState(null);
  const [editForm, setEditForm] = useState({ team_name: '', team_size: 1, score: 0 });
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  const fetchTeams = () => api.get('/admin/teams').then(res => setTeams(res.data));
  useEffect(() => { fetchTeams(); }, []);
  
  const handleAssignID = async (teamIdDb) => {
    const newVal = prompt('Enter Team ID (e.g. 201, 301):');
    if (!newVal) return;
    try {
      await api.post(`/admin/teams/${teamIdDb}/assign-team-id`, { team_id: newVal });
      toast.success('Assigned');
      fetchTeams();
    } catch(e) { toast.error(e.response?.data?.error || 'Failed'); }
  }

  const openEdit = (t) => {
      setSelected(t);
      setEditForm({ team_name: t.team_name, team_size: t.team_size, score: t.score, members: JSON.parse(JSON.stringify(t.members || [])) });
      setViewMode('edit');
  };

  const handleMemberChange = (index, field, val) => {
      const ms = [...editForm.members];
      ms[index][field] = val;
      setEditForm({...editForm, members: ms});
  };

  const addMemberRow = () => {
      setEditForm({...editForm, members: [...(editForm.members||[]), { id: null, member_name: '', email: '' }]});
  };

  const removeMemberRow = (index) => {
      const ms = editForm.members.filter((_, i) => i !== index);
      setEditForm({...editForm, members: ms});
  };

  const handleEditSave = async (e) => {
      e.preventDefault();
      try {
          await api.put(`/admin/teams/${selected.id}`, editForm);
          toast.success('Team Updated');
          setViewMode(null);
          fetchTeams();
      } catch(err) { toast.error('Update failed'); }
  };

  const handleDelete = async () => {
      if (deleteConfirmText !== selected.team_name) return toast.error('Name mismatch');
      try {
          await api.delete(`/admin/teams/${selected.id}`);
          toast.success('Team Deleted');
          setViewMode(null);
          fetchTeams();
      } catch(err) { toast.error('Delete failed'); }
  };

  return (
    <div className="flex flex-col gap-6">
       <h1 className="text-2xl font-mono text-danger flex items-center gap-3"><Users size={28} /> TEAMS</h1>
       <Card className="p-0 overflow-hidden overflow-x-auto">
         <table className="w-full text-left font-mono text-sm border-collapse">
            <thead>
              <tr className="bg-surfaceHover border-b border-border">
                <th className="p-4 text-textMuted">ID</th>
                <th className="p-4 text-textMuted">TEAM NAME</th>
                <th className="p-4 text-textMuted">MEMBERS</th>
                <th className="p-4 text-textMuted">SCORE</th>
                <th className="p-4 text-textMuted">SOLVED</th>
                <th className="p-4 text-right text-textMuted">ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {teams.map(t => (
                <tr key={t.id} className="border-b border-border/50 hover:bg-surfaceHover/50">
                   <td className="p-4">{t.team_id ? <Badge variant="primary">{t.team_id}</Badge> : <Badge variant="warning">PENDING</Badge>}</td>
                   <td className="p-4 font-bold">{t.team_name} <span className="text-textMuted">({t.team_size})</span></td>
                   <td className="p-4">{t.members.map(m => m.member_name).join(', ')}</td>
                   <td className="p-4 text-primary">{t.score}</td>
                   <td className="p-4 text-secondary">{t.solved}</td>
                   <td className="p-4 flex justify-end gap-2">
                     {!t.team_id && <Button variant="ghost" onClick={() => handleAssignID(t.id)}>Assign ID</Button>}
                     <Button variant="ghost" className="px-2" onClick={() => openEdit(t)}>EDIT</Button>
                     <Button variant="ghost" className="px-2 text-danger hover:bg-danger/10" onClick={() => { setSelected(t); setDeleteConfirmText(''); setViewMode('delete'); }}>DELETE</Button>
                   </td>
                </tr>
              ))}
            </tbody>
         </table>
       </Card>

        {/* Edit Modal */}
        <Modal isOpen={viewMode === 'edit'} onClose={() => setViewMode(null)} title="EDIT TEAM & MEMBERS">
            {selected && (
                <form onSubmit={handleEditSave} className="flex flex-col gap-6">
                    <div className="grid grid-cols-2 gap-4">
                        <Input label="Team Name" value={editForm.team_name} onChange={e=>setEditForm({...editForm, team_name: e.target.value})} />
                        <Input label="Team Size" type="number" value={editForm.team_size} onChange={e=>setEditForm({...editForm, team_size: Number(e.target.value)})} />
                    </div>
                    <div className="grid grid-cols-1 gap-4">
                        <Input label="Score (Override Tracking)" type="number" value={editForm.score} onChange={e=>setEditForm({...editForm, score: Number(e.target.value)})} />
                    </div>

                    <div className="flex flex-col gap-2 border-t border-border pt-4">
                        <div className="flex justify-between items-center mb-2">
                           <h3 className="font-mono text-primary text-sm tracking-widest flex items-center gap-2"><User size={16} /> MEMBER ROSTER</h3>
                           <Button type="button" variant="ghost" onClick={addMemberRow} className="text-xs px-2 py-1 flex items-center gap-1 border border-border hover:bg-surfaceHover"><Plus size={14}/> ADD ROW</Button>
                        </div>
                        {editForm.members && editForm.members.map((m, i) => (
                           <div key={i} className="flex gap-2 items-center">
                              <Input placeholder="Member Name" value={m.member_name} onChange={e=>handleMemberChange(i, 'member_name', e.target.value)} required />
                              <Input placeholder="Email" type="email" value={m.email} onChange={e=>handleMemberChange(i, 'email', e.target.value)} required />
                              <Button type="button" variant="ghost" onClick={()=>removeMemberRow(i)} className="text-danger border border-transparent hover:border-danger hover:bg-danger/10 p-2"><Trash2 size={16}/></Button>
                           </div>
                        ))}
                    </div>

                    <div className="flex justify-end gap-2 pt-4 border-t border-border mt-2">
                        <Button type="button" variant="ghost" onClick={() => setViewMode(null)}>CANCEL</Button>
                        <Button type="submit" variant="primary">SAVE CHANGES</Button>
                    </div>
                </form>
            )}
        </Modal>

        {/* Delete Modal */}
        <Modal isOpen={viewMode === 'delete'} onClose={() => setViewMode(null)} title="DELETE TEAM [WARNING]">
            {selected && (
                <div className="flex flex-col gap-6">
                    <p className="text-textPrimary font-sans">
                        Are you sure you want to completely DESTROY <span className="text-danger font-bold font-mono">{selected.team_name}</span>?
                        This will securely erase ALL team members and submissions associated with it. This action is irreversible.
                    </p>

                    <div className="mt-2">
                        <label className="text-xs font-mono text-textMuted mb-1 block">To confirm, type "{selected.team_name}":</label>
                        <Input value={deleteConfirmText} onChange={e=>setDeleteConfirmText(e.target.value)} placeholder={selected.team_name} />
                    </div>

                    <div className="flex justify-between items-center mt-4">
                        <Button variant="ghost" onClick={() => setViewMode(null)}>CANCEL</Button>
                        <Button variant="danger" disabled={deleteConfirmText !== selected.team_name} onClick={handleDelete}>
                            CONFIRM DELETE
                        </Button>
                    </div>
                </div>
            )}
        </Modal>
    </div>
  );
}

export const AdminSubmissions = () => {
    const [subs, setSubs] = useState([]);
    const [selected, setSelected] = useState(null);

    useEffect(() => { api.get('/admin/submissions').then(res => setSubs(res.data)); }, []);

    const calcTimeStr = (submittedAt, startedAt) => {
        if (!startedAt) return 'Unknown (No Timer)';
        const el = new Date(submittedAt) - new Date(startedAt);
        if (el <= 0) return '0s';
        const m = Math.floor(el / 60000);
        const s = ((el % 60000) / 1000).toFixed(0);
        return `\${m}m \${s}s`;
    };

    return (
      <div className="flex flex-col gap-6">
         <h1 className="text-2xl font-mono text-danger flex items-center gap-3"><FileText size={28} /> SUBMISSIONS</h1>
         <Card className="p-0 overflow-hidden overflow-x-auto">
           <table className="w-full text-left font-mono text-sm border-collapse whitespace-nowrap">
              <thead>
                <tr className="bg-surfaceHover border-b border-border">
                  <th className="p-4 text-textMuted">TIME</th>
                  <th className="p-4 text-textMuted">TEAM</th>
                  <th className="p-4 text-textMuted">CHALLENGE</th>
                  <th className="p-4 text-textMuted">STATUS</th>
                  <th className="p-4 text-right text-textMuted">ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {subs.map(s => (
                  <tr key={s.id} className="border-b border-border/50 hover:bg-surfaceHover/50">
                     <td className="p-4 text-textMuted">{new Date(s.submitted_at).toLocaleTimeString('en-US', {hour12: false})}</td>
                     <td className="p-4">{s.team_name} <Badge>{s.display_team_id}</Badge></td>
                     <td className="p-4 text-secondary">{s.challenge_title}</td>
                     <td className="p-4">{s.is_correct ? <Badge variant="primary">CORRECT</Badge> : <Badge variant="danger">WRONG</Badge>}</td>
                     <td className="p-4 text-right">
                         <Button variant="ghost" className="px-3 py-1" onClick={() => setSelected(s)}>VIEW</Button>
                     </td>
                  </tr>
                ))}
              </tbody>
           </table>
         </Card>

         <Modal isOpen={!!selected} onClose={() => setSelected(null)} title="SUBMISSION EVENT LOG">
           {selected && (
               <div className="flex flex-col gap-4 font-mono text-sm leading-relaxed p-2">
                   <div className="flex justify-between border-b border-border/40 pb-2">
                       <span className="text-textMuted">Origin Team:</span>
                       <span className="font-bold text-lg">{selected.team_name} <span className="opacity-50">[{selected.display_team_id}]</span></span>
                   </div>
                   <div className="flex justify-between border-b border-border/40 pb-2 items-center">
                       <span className="text-textMuted">Member (Actor):</span>
                       <span className="text-primary bg-primary/10 px-2 py-1 border border-primary/20 rounded">{selected.member_name || 'System / Missing Token'}</span>
                   </div>
                   <div className="flex justify-between border-b border-border/40 pb-2">
                       <span className="text-textMuted">Target Challenge:</span>
                       <span className="text-secondary font-bold">{selected.challenge_title}</span>
                   </div>
                   <div className="flex justify-between border-b border-border/40 pb-2">
                       <span className="text-textMuted">Total Time Elapsed:</span>
                       <span className="text-warning font-bold tracking-widest">{calcTimeStr(selected.submitted_at, selected.started_at)}</span>
                   </div>
                   <div className="flex flex-col gap-2 pt-2">
                       <span className="text-textMuted uppercase text-xs">Submitted Flag Token:</span>
                       <div className="bg-background p-4 border border-border rounded text-textPrimary text-base break-all selectable cursor-text">
                           {selected.submitted_flag}
                       </div>
                   </div>
               </div>
           )}
         </Modal>
      </div>
    );
  }

export const AdminAlerts = () => {
   const [alerts, setAlerts] = useState([]);
   const [liveSubs, setLiveSubs] = useState([]);
   const [expanded, setExpanded] = useState(null);
   const [filter, setFilter] = useState('ALL');

   const fetchAlerts = () => api.get('/admin/suspicious').then(res => setAlerts(res.data));
   const fetchLive = () => api.get('/admin/submissions/live').then(res => setLiveSubs(res.data));
   
   useEffect(() => { 
       fetchAlerts(); 
       fetchLive();
       const i = setInterval(fetchLive, 15000);
       return () => clearInterval(i);
   }, []);
   
   const markReviewed = async (id) => {
      await api.post(`/admin/suspicious/${id}/review`);
      fetchAlerts();
   };

   const markAllReviewed = async () => {
      const unreviewedIdList = alerts.filter(a => !a.reviewed).map(a => a.id);
      await Promise.all(unreviewedIdList.map(id => api.post(`/admin/suspicious/${id}/review`)));
      fetchAlerts();
   };

   const filteredAlerts = alerts.filter(a => {
       if (filter === 'UNREVIEWED') return !a.reviewed;
       if (filter === 'REVIEWED') return a.reviewed;
       if (filter.startsWith('REASON:')) return a.reason === filter.split(':')[1];
       return true;
   });

   return (
     <div className="flex flex-col gap-8">
        
        {/* SECTION A: LIVE MONITORING PANEL */}
        <section className="flex flex-col gap-2">
            <h2 className="text-xl font-mono text-danger flex items-center gap-2"><AlertTriangle size={20}/> LIVE SUBMISSION MONITOR</h2>
            <div className="bg-[#050810] border border-border p-4 rounded h-64 overflow-y-auto font-mono text-sm leading-relaxed whitespace-nowrap shadow-inner flex flex-col gap-1">
                {liveSubs.map(sub => {
                    const timeStr = new Date(sub.submitted_at).toLocaleTimeString('en-GB'); // 24h format
                    let rowColor = sub.is_correct ? 'text-primary' : 'text-danger';
                    if (sub.flagged_reason) rowColor = 'text-warning bg-warning/10';

                    return (
                        <div key={sub.id} className={`${rowColor} px-2 rounded`}>
                            <span className="text-textMuted">[{timeStr}]</span> 
                            <span className="font-bold ml-2">[{sub.display_team_id}]</span> 
                            <span className="ml-2 text-textPrimary">{sub.challenge_title}</span> 
                            <span className="mx-2 text-textMuted">→</span> 
                            <span className="opacity-80">{sub.submitted_flag}</span> 
                            <span className="mx-2 text-textMuted">→</span> 
                            <span className="font-bold">{sub.is_correct ? '✓ CORRECT' : '✗ WRONG'}</span>
                            {sub.flagged_reason && <span className="ml-2 animate-pulse font-bold">⚠ {sub.flagged_reason}</span>}
                        </div>
                    )
                })}
                {liveSubs.length === 0 && <div className="text-textMuted italic">Waiting for submissions to appear...</div>}
            </div>
        </section>

        {/* SECTION B: FLAGGED ALERTS TABLE */}
        <section className="flex flex-col gap-2">
            <div className="flex justify-between items-end border-b border-border pb-2">
                 <h2 className="text-xl font-mono text-danger flex items-center gap-2"><ShieldCheck size={20}/> FLAGGED ALERTS LIST</h2>
                 <div className="flex gap-2 items-center">
                    <select className="bg-surface border border-border text-textMuted text-xs font-mono p-1 rounded outline-none" value={filter} onChange={e=>setFilter(e.target.value)}>
                        <option value="ALL">FILTER: ALL</option>
                        <option value="UNREVIEWED">UNREVIEWED ONLY</option>
                        <option value="REASON:AI_USERAGENT">REASON: AI USERAGENT</option>
                        <option value="REASON:UNAUTHORIZED_LOGIN">REASON: UNAUTH LOGIN</option>
                        <option value="REASON:MAX_ATTEMPTS">REASON: MAX ATTEMPTS</option>
                        <option value="REASON:BRUTE_FORCE">REASON: BRUTE FORCE</option>
                        <option value="REASON:FLAG_SHARE">REASON: FLAG SHARE</option>
                        <option value="REASON:FAST_SOLVE">REASON: FAST SOLVE</option>
                        <option value="REASON:DUPLICATE_IP">REASON: DUPLICATE IP</option>
                    </select>
                    <Button variant="ghost" onClick={markAllReviewed} className="text-xs py-1 px-2 text-secondary">MARK ALL REVIEWED</Button>
                 </div>
            </div>
            
            <Card className="p-0 overflow-hidden overflow-x-auto">
            <table className="w-full text-left font-mono text-sm border-collapse">
                <thead>
                <tr className="bg-surfaceHover border-b border-border">
                    <th className="p-4 text-textMuted">TIME</th>
                    <th className="p-4 text-textMuted">TEAM</th>
                    <th className="p-4 text-textMuted">REASON</th>
                    <th className="p-4 text-textMuted">DETAILS</th>
                    <th className="p-4 text-right text-textMuted">ACTIONS</th>
                </tr>
                </thead>
                <tbody>
                {filteredAlerts.length === 0 ? <tr><td colSpan="5" className="p-8 text-center text-textMuted">No alerts match this filter.</td></tr> : null}
                {filteredAlerts.map(a => {
                    const sev = getSeverity(a.reason);
                    const isExpanded = expanded === a.id;
                    return (
                    <React.Fragment key={a.id}>
                        <tr className={`border-b border-border/50 hover:bg-surfaceHover/50 transition-all ${a.reviewed ? 'opacity-40 bg-background' : `bg-${sev.color}/5`}`}>
                            <td className="p-4 text-textMuted">{new Date(a.created_at).toLocaleTimeString()}</td>
                            <td className="p-4 font-bold">{a.team_name} <span className="text-textMuted font-normal">[{a.display_team_id}]</span></td>
                            <td className="p-4 flex gap-1 items-center font-bold">
                                <Badge variant={sev.color}>{a.reason}</Badge>
                            </td>
                            <td className="p-4 font-mono text-xs max-w-[200px] truncate cursor-pointer text-textMuted hover:text-textPrimary" onClick={() => setExpanded(isExpanded ? null : a.id)}>
                                {a.details}
                            </td>
                            <td className="p-4 text-right flex justify-end gap-2">
                                {!a.reviewed ? <Button variant="ghost" onClick={()=>markReviewed(a.id)} className={`text-${sev.color}`}><ShieldCheck size={16}/> MAR</Button> : <Badge>REVIEWED</Badge>}
                            </td>
                        </tr>
                        {isExpanded && (
                            <tr className="bg-[#050810]">
                               <td colSpan="5" className="p-4 border-b border-border font-mono text-xs">
                                  <pre className="text-secondary overflow-x-auto whitespace-pre-wrap">{JSON.stringify(JSON.parse(a.details), null, 2)}</pre>
                               </td>
                            </tr>
                        )}
                    </React.Fragment>
                )})}
                </tbody>
            </table>
            </Card>
        </section>
     </div>
   );
}
