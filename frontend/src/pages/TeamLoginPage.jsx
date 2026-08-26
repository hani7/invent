import React, { useState } from 'react';
import { User, Lock, ArrowRight, Loader2 } from 'lucide-react';
import api from '../api/axios';

export function TeamLoginPage({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/token/', { username, password });
      localStorage.setItem('access_token', res.data.access);
      localStorage.setItem('refresh_token', res.data.refresh);
      localStorage.setItem('is_team', 'true');
      localStorage.setItem('team_username', username);
      // Fetch team type
      try {
        const meRes = await api.get('/users/me/');
        localStorage.setItem('team_type', meRes.data.team_type || 'stock');
      } catch(e) {
        localStorage.setItem('team_type', 'stock');
      }
      onLogin();
    } catch (err) {
      setError('Identifiants incorrects');
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col justify-center items-center bg-gray-900 font-sans overflow-hidden">
      {/* Background Image with Red Overlay */}
      <div 
        className="absolute inset-0 bg-cover bg-center z-0"
        style={{ backgroundImage: 'url(/plane1.jpg)' }}
      ></div>
      <div className="absolute inset-0 bg-[#e3000f]/60 z-0"></div>

      {/* Main Content */}
      <div className="z-10 w-full max-w-md px-6 flex flex-col items-center">
        {/* Logo */}
        <div className="mb-10 w-full flex justify-center">
          <img 
            src="/air.png" 
            alt="Air Algérie" 
            className="h-20 object-contain drop-shadow-2xl animate-pulse"
          />
        </div>

        {/* Login Box */}
        <div className="bg-white/10 backdrop-blur-md w-full rounded-[32px] p-8 shadow-2xl border border-white/20">
          <div className="text-center mb-8">
            <h1 className="text-2xl font-black text-white tracking-tight uppercase drop-shadow-md">Espace Équipe</h1>
            <p className="text-sm font-medium text-white/80 mt-2">Connectez-vous pour scanner et imprimer</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="bg-red-500/20 backdrop-blur-sm text-white px-4 py-3 rounded-xl text-sm font-bold text-center border border-red-400/30">
                {error}
              </div>
            )}
            
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-white/90 uppercase tracking-wider pl-1 drop-shadow-sm">Nom d'utilisateur</label>
              <div className="relative">
                <User size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/70" />
                <input 
                  type="text" 
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  className="w-full bg-white/10 border-2 border-white/20 rounded-2xl py-3.5 pl-11 pr-4 font-bold text-white placeholder-white/50 focus:outline-none focus:border-white/50 focus:bg-white/20 transition-all backdrop-blur-sm shadow-inner"
                  placeholder="Ex: scanner_bo1"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-white/90 uppercase tracking-wider pl-1 drop-shadow-sm">Mot de passe</label>
              <div className="relative">
                <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/70" />
                <input 
                  type="password" 
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full bg-white/10 border-2 border-white/20 rounded-2xl py-3.5 pl-11 pr-4 font-bold text-white placeholder-white/50 focus:outline-none focus:border-white/50 focus:bg-white/20 transition-all backdrop-blur-sm shadow-inner"
                  placeholder="••••••••"
                  required
                />
              </div>
            </div>

            <button 
              type="submit" 
              disabled={loading}
              className="w-full mt-4 bg-white text-[#e3000f] rounded-2xl py-4 font-black text-[15px] flex items-center justify-center gap-2 hover:bg-white/90 hover:shadow-xl hover:shadow-white/20 hover:-translate-y-0.5 transition-all disabled:opacity-70 disabled:hover:translate-y-0 shadow-lg"
            >
              {loading ? (
                <Loader2 size={20} className="animate-spin text-[#e3000f]" />
              ) : (
                <>
                  Se connecter
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>
        </div>

        {/* Footer */}
        <div className="mt-8 text-center text-white/70 text-xs font-medium">
          <p>Air Algérie Inventory © {new Date().getFullYear()}</p>
          <p className="mt-1 opacity-60">Version Mobile v1.0</p>
        </div>
      </div>
    </div>
  );
}
