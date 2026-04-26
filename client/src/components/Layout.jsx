import React, { useEffect, useState } from 'react';
import { Outlet, NavLink, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Terminal, ShieldAlert, Users, LayoutDashboard, Flag, LogOut, Award, Bell } from 'lucide-react';
import { Badge } from './UI';
import api from '../api/axios';

export const Layout = () => {
  const { role, teamId, logout } = useAuth();
  const navigate = useNavigate();
  const [alertData, setAlertData] = useState({ count: 0, latest: [] });
  const [bellOpen, setBellOpen] = useState(false);

  useEffect(() => {
    if (role === 'admin' || role === 'superadmin') {
      const fetchAlerts = () => {
        api.get('/admin/suspicious/count')
           .then(res => setAlertData(res.data))
           .catch(console.error);
      };
      fetchAlerts();
      const interval = setInterval(fetchAlerts, 30000);
      return () => clearInterval(interval);
    }
  }, [role]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const participantLinks = [
    { to: '/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={18} /> },
    { to: '/dashboard/challenges', label: 'Challenges', icon: <Flag size={18} /> },
    { to: '/dashboard/team', label: 'My Team', icon: <Users size={18} /> },
    { to: '/scoreboard', label: 'Scoreboard', icon: <Award size={18} /> },
  ];

  const adminLinks = [
    { to: '/admin', label: 'Admin Hub', icon: <LayoutDashboard size={18} /> },
    { to: '/admin/challenges', label: 'Challenges', icon: <Flag size={18} /> },
    { to: '/admin/teams', label: 'Teams', icon: <Users size={18} /> },
    { to: '/admin/participants', label: 'Participants', icon: <Terminal size={18} /> },
    { to: '/admin/submissions', label: 'Submissions', icon: <Terminal size={18} /> },
    { to: '/admin/suspicious', label: 'Alerts', icon: <ShieldAlert size={18} className={alertData.count > 0 ? "text-danger" : ""} /> },
    { to: '/scoreboard', label: 'Public Scoreboard', icon: <Award size={18} /> },
  ];

  const links = role === 'participant' ? participantLinks : adminLinks;

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Sidebar */}
      <aside className="w-64 border-r border-border bg-surface flex flex-col z-20">
        <div className="p-6 border-b border-border flex flex-col gap-2">
          <h1 className="text-2xl font-bold font-mono text-primary flex items-center gap-2">
            <Terminal /> HACK-ERA
          </h1>
          <div className="flex gap-2 mt-2">
             <Badge variant={role === 'participant' ? 'primary' : 'danger'}>
                {role.toUpperCase()}
             </Badge>
             {role === 'participant' && teamId && (
                <Badge variant="secondary">Team: {teamId}</Badge>
             )}
          </div>
        </div>

        <nav className="flex-1 p-4 flex flex-col gap-2 overflow-y-auto">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/dashboard' || link.to === '/admin'}
              className={({ isActive }) => 
                `flex items-center gap-3 px-4 py-3 rounded transition-colors font-mono text-sm
                ${isActive ? 'bg-primary/10 text-primary border-l-2 border-primary' : 'text-textMuted hover:bg-surfaceHover hover:text-textPrimary'}`
              }
            >
              {link.icon} {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-border">
          <button 
            onClick={handleLogout}
            className="flex w-full items-center gap-3 px-4 py-3 rounded text-textMuted hover:bg-surfaceHover hover:text-danger transition-colors font-mono text-sm"
          >
            <LogOut size={18} /> Logout
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        <header className="h-16 border-b border-border bg-surface/50 backdrop-blur flex items-center justify-between px-8 z-20">
          <span className="text-sm font-mono text-textMuted hidden md:inline">Session Active • {new Date().toLocaleDateString()}</span>
          
          <div className="flex items-center gap-6 ml-auto">
             {(role === 'admin' || role === 'superadmin') && (
                <div className="relative">
                   <button onClick={() => setBellOpen(!bellOpen)} className="relative p-2 text-textMuted hover:text-primary transition-colors">
                     <Bell size={20} />
                     {alertData.count > 0 && <span className="absolute top-1 right-1 w-4 h-4 bg-danger text-[10px] font-bold text-white rounded-full flex items-center justify-center">{alertData.count}</span>}
                   </button>

                   {bellOpen && (
                     <div className="absolute right-0 mt-2 w-80 bg-surface border border-border shadow-xl rounded z-50 flex flex-col overflow-hidden animate-in fade-in slide-in-from-top-2">
                        <div className="p-3 border-b border-border bg-surfaceHover font-mono text-sm text-textMuted flex justify-between">
                           LATEST ALERTS {alertData.count > 0 && <Badge variant="danger">{alertData.count} UNREVIEWED</Badge>}
                        </div>
                        <div className="max-h-64 overflow-y-auto w-full">
                           {alertData.latest?.length === 0 ? (
                              <div className="p-4 text-center text-sm text-textMuted font-mono">No new alerts.</div>
                           ) : (
                              alertData.latest.map(a => (
                                <div key={a.id} className="p-3 border-b border-border/50 hover:bg-background/50 flex flex-col gap-1">
                                    <div className="flex justify-between items-start">
                                      <span className="font-bold text-sm text-textPrimary">{a.team_name} [{a.display_team_id}]</span>
                                      <Badge variant="danger">{a.reason}</Badge>
                                    </div>
                                    <span className="text-xs text-textMuted">{new Date(a.created_at).toLocaleTimeString()}</span>
                                    <Link to={`/admin/suspicious`} onClick={()=>setBellOpen(false)} className="text-xs font-mono text-primary mt-1 hover:underline">View Alert →</Link>
                                </div>
                              ))
                           )}
                        </div>
                        <Link to="/admin/suspicious" onClick={()=>setBellOpen(false)} className="p-3 bg-surfaceHover text-center border-t border-border font-mono text-sm text-primary hover:text-textPrimary transition-colors w-full block">
                           View All Alerts →
                        </Link>
                     </div>
                   )}
                </div>
             )}
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-8 block w-full relative">
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e2d40_1px,transparent_1px),linear-gradient(to_bottom,#1e2d40_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-20 pointer-events-none z-0"></div>
          
          <div className="relative z-10 max-w-7xl mx-auto w-full">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
};
