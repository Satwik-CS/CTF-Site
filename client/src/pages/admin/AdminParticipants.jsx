import React, { useEffect, useState } from 'react';
import api from '../../api/axios';
import { Card, Badge, Button, Input, Modal } from '../../components/UI';
import { Users, Eye, Edit, Trash2, Slash, UserCheck } from 'lucide-react';
import toast from 'react-hot-toast';

export const AdminParticipants = () => {
    const [participants, setParticipants] = useState([]);
    const [selected, setSelected] = useState(null);
    const [viewMode, setViewMode] = useState(null); // 'view', 'edit', 'delete'
    const [editForm, setEditForm] = useState({});
    const [deleteConfirmText, setDeleteConfirmText] = useState('');

    const fetchParticipants = () => api.get('/admin/participants').then(res => setParticipants(res.data));
    useEffect(() => { fetchParticipants(); }, []);

    const openView = async (id) => {
        const res = await api.get(`/admin/participants/${id}`);
        setSelected(res.data);
        setViewMode('view');
    };

    const openEdit = async (id) => {
        const res = await api.get(`/admin/participants/${id}`);
        setSelected(res.data);
        setEditForm({
            member_name: res.data.member_name || '',
            email: res.data.email || '',
            team_id_display: res.data.display_team_id || '',
            status: res.data.status,
            password: ''
        });
        setViewMode('edit');
    };

    const handleEditSave = async (e) => {
        e.preventDefault();
        try {
            await api.put(`/admin/participants/${selected.id}`, editForm);
            toast.success('[PARTICIPANT UPDATED]');
            setViewMode(null);
            fetchParticipants();
        } catch(err) { toast.error('Update failed'); }
    };

    const handleDelete = async () => {
        if (deleteConfirmText !== selected.username) {
            toast.error('Username confirmation does not match');
            return;
        }
        try {
            await api.delete(`/admin/participants/${selected.id}`);
            toast.success('[PARTICIPANT REMOVED]');
            setViewMode(null);
            fetchParticipants();
        } catch(err) { toast.error('Delete failed'); }
    }

    const toggleSuspend = async () => {
        try {
            if (selected.status === 'suspended') {
                await api.post(`/admin/participants/${selected.id}/unsuspend`);
                toast.success('Participant unsuspended');
            } else {
                await api.post(`/admin/participants/${selected.id}/suspend`);
                toast.success('Participant suspended');
            }
            setViewMode(null);
            fetchParticipants();
        } catch(err) { toast.error('Action failed'); }
    }

    return (
        <div className="flex flex-col gap-6">
            <h1 className="text-2xl font-mono text-danger flex items-center gap-3"><Users size={28} /> PARTICIPANTS</h1>
            
            <Card className="p-0 overflow-hidden overflow-x-auto">
                <table className="w-full text-left font-mono text-sm border-collapse">
                    <thead>
                        <tr className="bg-surfaceHover border-b border-border">
                            <th className="p-4 text-textMuted">MEMBER / EMAIL</th>
                            <th className="p-4 text-textMuted">TEAM</th>
                            <th className="p-4 text-textMuted">ROLE</th>
                            <th className="p-4 text-textMuted">STATUS</th>
                            <th className="p-4 text-right text-textMuted">ACTIONS</th>
                        </tr>
                    </thead>
                    <tbody>
                        {participants.map(p => (
                            <tr key={p.id} className="border-b border-border/50 hover:bg-surfaceHover/50">
                                <td className="p-4">
                                    <div className="font-bold text-textPrimary">{p.member_name || p.username}</div>
                                    <div className="text-xs text-textMuted">{p.email || 'N/A'}</div>
                                </td>
                                <td className="p-4">
                                    {p.team_name ? (
                                        <div>
                                            <span className="font-bold">{p.team_name}</span> <Badge>{p.display_team_id}</Badge>
                                        </div>
                                    ) : <span className="text-textMuted italic">No Team</span>}
                                </td>
                                <td className="p-4"><Badge>{p.role}</Badge></td>
                                <td className="p-4">
                                    {p.status === 'active' ? <Badge variant="primary">ACTIVE</Badge> : <Badge variant="danger">SUSPENDED</Badge>}
                                </td>
                                <td className="p-4 flex justify-end gap-2">
                                    <Button variant="ghost" className="px-2" onClick={() => openView(p.id)}><Eye size={16} /></Button>
                                    <Button variant="ghost" className="px-2" onClick={() => openEdit(p.id)}><Edit size={16} /></Button>
                                    <Button variant="ghost" className="px-2 text-danger hover:bg-danger/10" onClick={() => { setSelected(p); setDeleteConfirmText(''); setViewMode('delete'); }}><Trash2 size={16} /></Button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </Card>

            {/* View Modal */}
            <Modal isOpen={viewMode === 'view'} onClose={() => setViewMode(null)} title="PARTICIPANT FORENSICS">
                {selected && (
                    <div className="flex flex-col gap-6">
                        <div className="grid grid-cols-2 gap-4">
                            <Card className="p-4">
                                <h3 className="font-mono text-xs text-textMuted mb-2">PERSONAL INFO</h3>
                                <div className="text-lg text-primary">{selected.member_name || selected.username}</div>
                                <div className="text-sm font-mono text-textMuted">{selected.email}</div>
                                <div className="text-xs font-mono mt-2">Joined: {new Date(selected.created_at).toLocaleString()}</div>
                                <div className="mt-2 text-warning animate-pulse">
                                   {selected.status === 'suspended' && "[ACCOUNT SUSPENDED]"}
                                </div>
                            </Card>
                            <Card className="p-4">
                                <h3 className="font-mono text-xs text-textMuted mb-2">NETWORK INFO</h3>
                                <div className="text-sm font-mono mb-1">IP: {selected.network?.ip_address || 'Unknown'}</div>
                                <div className="text-xs font-mono text-textMuted truncate" title={selected.network?.user_agent}>
                                    UA: {selected.network?.user_agent || 'Unknown'}
                                </div>
                            </Card>
                        </div>

                        <Card className="p-4">
                             <h3 className="font-mono text-xs text-textMuted mb-2">TEAM & ROSTER [{selected.team_name}]</h3>
                             <div className="flex flex-wrap gap-2">
                                 {selected.teammates && selected.teammates.map((t, i) => (
                                     <Badge key={i} variant={t.member_name === selected.member_name ? "primary" : "muted"}>
                                         {t.member_name}
                                     </Badge>
                                 ))}
                             </div>
                        </Card>

                        {selected.suspicious_flags && selected.suspicious_flags.length > 0 && (
                            <div className="border border-danger rounded p-4 bg-danger/5">
                                <h3 className="font-mono text-danger mb-2">SUSPICIOUS ACTIVITY ({selected.suspicious_flags.length} FLAGS)</h3>
                                <ul className="flex flex-col gap-2">
                                    {selected.suspicious_flags.map((f, i) => (
                                        <li key={i} className="text-xs font-mono text-textMuted flex gap-2">
                                            <Badge variant="danger">{f.reason}</Badge> {new Date(f.created_at).toLocaleTimeString()}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                        
                        <div className="mt-4">
                             <h3 className="font-mono text-sm text-primary border-b border-border mb-2 pb-1">SUBMISSION HISTORY</h3>
                             <div className="max-h-48 overflow-y-auto text-xs font-mono flex flex-col gap-1">
                                {selected.submissions && selected.submissions.map((s, i) => (
                                    <div key={i} className="flex justify-between border-b border-border/30 pb-1">
                                       <span className="truncate w-32">{s.challenge_title}</span>
                                       <span className="text-textMuted">{s.submitted_flag}</span>
                                       {s.is_correct ? <span className="text-primary">✓</span> : <span className="text-danger">✗</span>}
                                    </div>
                                ))}
                             </div>
                        </div>
                    </div>
                )}
            </Modal>

            {/* Edit Modal */}
            <Modal isOpen={viewMode === 'edit'} onClose={() => setViewMode(null)} title="EDIT PARTICIPANT">
                {selected && (
                    <form onSubmit={handleEditSave} className="flex flex-col gap-6">
                        <div className="grid grid-cols-2 gap-4">
                           <Input label="Member Name" value={editForm.member_name} onChange={e=>setEditForm({...editForm, member_name: e.target.value})} />
                           <Input label="Email" value={editForm.email} onChange={e=>setEditForm({...editForm, email: e.target.value})} />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                           <Input label="Team ID" value={editForm.team_id_display} onChange={e=>setEditForm({...editForm, team_id_display: e.target.value})} placeholder="e.g. 201" />
                           <Input label="Reset Password (Optional)" type="text" value={editForm.password} onChange={e=>setEditForm({...editForm, password: e.target.value})} placeholder="New password..." />
                        </div>
                        <div className="flex flex-col gap-2 p-4 border border-border bg-surfaceHover rounded">
                            <span className="font-mono text-sm text-textMuted">Quick Access Controls</span>
                            {selected.status === 'active' ? (
                                <Button type="button" variant="danger" onClick={toggleSuspend}><Slash size={16}/> SUSPEND USER</Button>
                            ) : (
                                <Button type="button" variant="primary" onClick={toggleSuspend}><UserCheck size={16}/> UNSUSPEND USER</Button>
                            )}
                        </div>
                        <div className="flex justify-end gap-2 pt-4 border-t border-border">
                            <Button variant="ghost" onClick={() => setViewMode(null)}>CANCEL</Button>
                            <Button type="submit" variant="primary">SAVE CHANGES</Button>
                        </div>
                    </form>
                )}
            </Modal>

            {/* Delete Modal */}
            <Modal isOpen={viewMode === 'delete'} onClose={() => setViewMode(null)} title="DELETE PARTICIPANT [WARNING]">
                {selected && (
                    <div className="flex flex-col gap-6">
                        <p className="text-textPrimary font-sans">
                            Are you sure you want to remove <span className="text-danger font-bold font-mono">{selected.member_name || selected.username}</span> from <span className="text-secondary font-bold font-mono">{selected.team_name}</span>?
                            This will securely soft-delete their account and obscure them from leaderboards. This action is irreversible.
                        </p>
                        
                        {selected.teammates && selected.teammates.length <= 2 && (
                            <div className="text-warning text-sm font-mono border border-warning p-3 bg-warning/10 rounded">
                                WARNING: This team will fall below minimum size (2). Consider deleting the whole team instead in the Teams tab.
                            </div>
                        )}

                        <div className="mt-2">
                           <label className="text-xs font-mono text-textMuted mb-1 block">To confirm, type "{selected.username}":</label>
                           <Input value={deleteConfirmText} onChange={e=>setDeleteConfirmText(e.target.value)} placeholder={selected.username} />
                        </div>

                        <div className="flex justify-between items-center mt-4">
                            <Button variant="ghost" onClick={() => setViewMode(null)}>CANCEL</Button>
                            <Button variant="danger" disabled={deleteConfirmText !== selected.username} onClick={handleDelete}>
                                CONFIRM DELETE
                            </Button>
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
};
