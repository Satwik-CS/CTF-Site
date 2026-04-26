import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../../api/axios';
import { Terminal, Plus, Trash2 } from 'lucide-react';
import { Card, Input, Button } from '../../components/UI';
import toast from 'react-hot-toast';

export const Register = () => {
  const [teamName, setTeamName] = useState('');
  const [password, setPassword] = useState('');
  const [teamSize, setTeamSize] = useState(2);
  const [members, setMembers] = useState([{ name: '', email: '' }, { name: '', email: '' }]);
  const [role, setRole] = useState('Leader');
  const navigate = useNavigate();

  const handleSizeChange = (size) => {
    setTeamSize(size);
    if (size === 3 && members.length === 2) {
      setMembers([...members, { name: '', email: '' }]);
    } else if (size === 2 && members.length === 3) {
      setMembers(members.slice(0, 2));
    }
  };

  const handleMemberChange = (index, field, value) => {
    const newM = [...members];
    newM[index][field] = value;
    setMembers(newM);
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/auth/register', {
        team_name: teamName,
        team_size: teamSize,
        members,
        password
      });
      toast.success(res.data.message);
      navigate('/login');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Registration failed');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative py-12">
       <div className="w-full max-w-2xl z-10 flex flex-col gap-6">
        <div className="text-center">
          <Terminal size={48} className="mx-auto text-primary mb-4" />
          <h1 className="text-3xl font-mono font-bold text-primary tracking-wider">TEAM REGISTRATION</h1>
        </div>

        <Card className="p-8">
           <div className="flex gap-4 mb-8 border-b border-border pb-4">
              <Button onClick={() => setRole('Leader')} variant={role === 'Leader' ? 'primary' : 'ghost'} className="flex-1">Register as Team Leader</Button>
              <Button onClick={() => setRole('Participant')} variant={role === 'Participant' ? 'primary' : 'ghost'} className="flex-1">Register as Participant</Button>
           </div>
           
           {role === 'Leader' ? (
              <form onSubmit={handleRegister} className="flex flex-col gap-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Input label="TEAM NAME" value={teamName} onChange={e=>setTeamName(e.target.value)} required />
                  <Input label="TEAM PASSWORD" type="password" value={password} onChange={e=>setPassword(e.target.value)} required />
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-sm text-textMuted font-mono">TEAM SIZE</label>
                  <div className="flex gap-4">
                     <Button type="button" onClick={()=>handleSizeChange(2)} variant={teamSize===2?'primary':'ghost'} className={teamSize===2?'border':'border border-border'}>2 MEMBERS</Button>
                     <Button type="button" onClick={()=>handleSizeChange(3)} variant={teamSize===3?'primary':'ghost'} className={teamSize===3?'border':'border border-border'}>3 MEMBERS</Button>
                  </div>
                </div>

                <div className="flex flex-col gap-4 mt-2">
                  <h3 className="font-mono text-primary text-lg border-b border-border pb-2">MEMBERS</h3>
                  {members.map((m, i) => (
                    <div key={i} className="flex gap-4 items-start">
                      <div className="flex-1">
                         <Input placeholder={`Member ${i+1} Name ${i===0?'(Leader)':''}`} value={m.name} onChange={e=>handleMemberChange(i, 'name', e.target.value)} required />
                      </div>
                      <div className="flex-1">
                         <Input placeholder={`Member ${i+1} Email`} type="email" value={m.email} onChange={e=>handleMemberChange(i, 'email', e.target.value)} required />
                      </div>
                    </div>
                  ))}
                </div>

                <Button type="submit" className="mt-4 text-lg py-3">REGISTER TEAM</Button>
              </form>
           ) : (
              <div className="flex flex-col items-center gap-6 py-8 text-center">
                 <h2 className="text-xl font-mono text-secondary">No Registration Required!</h2>
                 <p className="text-textMuted">As a Participant, your Team Leader will configure your account during team creation. You do not need to register. You can immediately log into the platform using your credentials!</p>
                 <Button onClick={() => navigate('/login')} variant="primary" className="mt-4">GO TO LOGIN</Button>
              </div>
           )}

           <div className="mt-6 text-center text-sm font-mono text-textMuted">
              Already registered? <Link to="/login" className="text-primary hover:underline">Return to Login</Link>
          </div>
        </Card>
      </div>
    </div>
  );
};
