import React, { createContext, useState, useContext, useEffect } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(localStorage.getItem('ctf_token'));
  const [role, setRole] = useState(localStorage.getItem('ctf_role'));
  const [teamId, setTeamId] = useState(localStorage.getItem('ctf_team'));
  const [isLoading, setIsLoading] = useState(false); // Initially false since we read from storage sync

  const login = async (payload) => {
    const res = await api.post('/auth/login', payload);
    const authData = res.data;
    
    setToken(authData.token);
    setRole(authData.role);
    setTeamId(authData.teamId?.toString());

    localStorage.setItem('ctf_token', authData.token);
    localStorage.setItem('ctf_role', authData.role);
    if(authData.teamId) localStorage.setItem('ctf_team', authData.teamId.toString());
    
    return authData.role;
  };

  const logout = () => {
    if (token) {
       api.post('/auth/logout').catch(() => {});
    }
    setToken(null);
    setRole(null);
    setTeamId(null);
    localStorage.removeItem('ctf_token');
    localStorage.removeItem('ctf_role');
    localStorage.removeItem('ctf_team');
  };

  useEffect(() => {
    if (token) {
        const ping = () => api.post('/auth/ping').catch(() => {});
        ping(); // initial ping
        const interval = setInterval(ping, 60000); // every 60s
        return () => clearInterval(interval);
    }
  }, [token]);

  return (
    <AuthContext.Provider value={{ token, role, teamId, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
