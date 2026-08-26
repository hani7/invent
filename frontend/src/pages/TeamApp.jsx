import React, { useState, useEffect, useRef } from 'react';
import { LogOut, QrCode, Printer, CheckCircle2, FileText, BarChart3, Clock, Menu, LayoutDashboard, FileSpreadsheet, Scale, Briefcase } from 'lucide-react';
import * as XLSX from 'xlsx';
import { TeamSituationPage } from './TeamSituationPage';
import { TeamUnitsPage } from './TeamUnitsPage';
import { TeamMyWorkPage } from './TeamMyWorkPage';
import localforage from 'localforage';
import PullToRefresh from 'react-simple-pull-to-refresh';

import api from '../api/axios';

export function TeamApp() {
  const [username, setUsername] = useState('Équipe');
  const [currentView, setCurrentView] = useState('dashboard');
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef(null);

  const [stats, setStats] = useState({
    scansDay: 0,
    printsDay: 0,
    scansTotal: 0,
    printsTotal: 0
  });
  const loadStats = async () => {
    try {
      const res = await api.get('/users/me/');
      setStats(res.data);
    } catch (err) {
      console.error('Failed to load stats', err);
    }
  };



  useEffect(() => {
    const user = localStorage.getItem('team_username');
    if (user) setUsername(user);
    // Close menu when clicking outside
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setShowMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (currentView === 'dashboard') {
      loadStats();
    }
  }, [currentView]);

  const handleLogout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('is_team');
    localStorage.removeItem('team_username');
    window.location.reload();
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans pb-8">
      {/* Header */}
      <header className="bg-[#e3000f] text-white px-5 py-4 flex items-center justify-between shadow-md z-30 sticky top-0 relative">
        <img src="/air.png" alt="Air Algérie" className="h-8 object-contain" />
        <div className="relative" ref={menuRef}>
          <button 
            onClick={() => setShowMenu(!showMenu)} 
            className="p-2 bg-black/10 rounded-full hover:bg-black/20 transition-colors"
          >
            <Menu size={20} />
          </button>

          {/* Popup Menu */}
          {showMenu && (
            <div className="absolute right-0 top-12 w-64 bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-50 animate-in slide-in-from-top-2 fade-in duration-200">
              <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/50">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Connecté en tant que</p>
                <p className="text-sm font-black text-gray-900 truncate">{username}</p>
              </div>
              <div className="flex flex-col p-2 gap-1">
                <button 
                  onClick={() => { setCurrentView('dashboard'); setShowMenu(false); }}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold transition-colors ${currentView === 'dashboard' ? 'bg-red-50 text-[#e3000f]' : 'text-gray-600 hover:bg-gray-100'}`}
                >
                  <LayoutDashboard size={18} className={currentView === 'dashboard' ? 'text-[#e3000f]' : 'text-gray-400'} />
                  Tableau de bord
                </button>
                <button 
                  onClick={() => { setCurrentView('mywork'); setShowMenu(false); }}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold transition-colors ${currentView === 'mywork' ? 'bg-red-50 text-[#e3000f]' : 'text-gray-600 hover:bg-gray-100'}`}
                >
                  <Briefcase size={18} className={currentView === 'mywork' ? 'text-[#e3000f]' : 'text-gray-400'} />
                  My Work
                </button>
                <button 
                  onClick={() => { setCurrentView('situation'); setShowMenu(false); }}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold transition-colors ${currentView === 'situation' ? 'bg-red-50 text-[#e3000f]' : 'text-gray-600 hover:bg-gray-100'}`}
                >
                  <FileSpreadsheet size={18} className={currentView === 'situation' ? 'text-[#e3000f]' : 'text-gray-400'} />
                  Situation magasin
                </button>
                <button 
                  onClick={() => { setCurrentView('units'); setShowMenu(false); }}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold transition-colors ${currentView === 'units' ? 'bg-red-50 text-[#e3000f]' : 'text-gray-600 hover:bg-gray-100'}`}
                >
                  <Scale size={18} className={currentView === 'units' ? 'text-[#e3000f]' : 'text-gray-400'} />
                  Unité de mesure
                </button>
                <div className="h-px bg-gray-100 my-1"></div>
                <button 
                  onClick={handleLogout}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold text-red-600 hover:bg-red-50 transition-colors"
                >
                  <LogOut size={18} />
                  Déconnexion
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col p-6 gap-6 relative z-10">
        {currentView === 'dashboard' && (
          <PullToRefresh 
            onRefresh={() => new Promise(resolve => { loadStats(); setTimeout(resolve, 800); })} 
            pullingContent={<div className="text-center py-4 text-xs font-bold text-gray-500">Tirer pour rafraîchir...</div>} 
            refreshingContent={<div className="text-center py-4 text-xs font-bold text-red-500">Mise à jour...</div>}
          >
            <div className="flex flex-col gap-6 pt-2 pb-10">
            {/* Welcome Section */}
        <div>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight">Hi, {username} 👋</h1>
          <p className="text-sm font-medium text-gray-500 mt-1">Voici votre tableau de bord du jour.</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm flex flex-col items-center justify-center text-center">
            <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mb-3">
              <CheckCircle2 size={24} />
            </div>
            <span className="text-2xl font-black text-gray-900 leading-none mb-1">{stats.scansDay}</span>
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Scans Auj.</span>
          </div>
          
          <div className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm flex flex-col items-center justify-center text-center">
            <div className="w-12 h-12 bg-orange-50 text-orange-600 rounded-full flex items-center justify-center mb-3">
              <FileText size={24} />
            </div>
            <span className="text-2xl font-black text-gray-900 leading-none mb-1">{stats.printsDay}</span>
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Impressions Auj.</span>
          </div>

          <div className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm flex flex-col items-center justify-center text-center">
            <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center mb-3">
              <BarChart3 size={24} />
            </div>
            <span className="text-2xl font-black text-gray-900 leading-none mb-1">{stats.scansTotal}</span>
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Total Scans</span>
          </div>

          <div className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm flex flex-col items-center justify-center text-center">
            <div className="w-12 h-12 bg-gray-50 text-gray-600 rounded-full flex items-center justify-center mb-3">
              <Clock size={24} />
            </div>
            <span className="text-2xl font-black text-gray-900 leading-none mb-1">{stats.printsTotal}</span>
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Total Impressions</span>
          </div>
        </div>

        <div className="w-full h-px bg-gray-200/50 my-2"></div>
        
        {/* Actions Grid */}
        <h2 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-[-10px]">Actions Rapides</h2>
        <button className="w-full bg-white border-2 border-gray-100 rounded-3xl p-6 flex items-center gap-5 shadow-sm hover:border-blue-500 hover:shadow-md transition-all">
          <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center shrink-0">
            <QrCode size={32} />
          </div>
          <div className="text-left">
            <h2 className="text-lg font-bold text-gray-900">Scanner Code QR</h2>
            <p className="text-xs text-gray-500 font-medium mt-1">Consommer ou vérifier un article</p>
          </div>
        </button>

        <button className="w-full bg-white border-2 border-gray-100 rounded-3xl p-6 flex items-center gap-5 shadow-sm hover:border-red-500 hover:shadow-md transition-all">
          <div className="w-16 h-16 bg-red-50 text-[#e3000f] rounded-full flex items-center justify-center shrink-0">
            <Printer size={32} />
          </div>
          <div className="text-left">
            <h2 className="text-lg font-bold text-gray-900">Imprimer Étiquette</h2>
            <p className="text-xs text-gray-500 font-medium mt-1">Générer une nouvelle étiquette 45x58mm</p>
          </div>
        </button>
            </div>
          </PullToRefresh>
        )}

        {currentView === 'situation' && (
          <TeamSituationPage />
        )}

        {currentView === 'mywork' && (
          <TeamMyWorkPage onScanSuccess={() => loadStats()} />
        )}

        {currentView === 'units' && (
          <TeamUnitsPage />
        )}
      </main>

      {/* ── Bottom Tab Bar ── */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg z-40 flex items-center justify-around px-2 pb-safe" style={{paddingBottom: 'env(safe-area-inset-bottom, 8px)'}}>
        <button
          onClick={() => setCurrentView('dashboard')}
          className={`flex flex-col items-center gap-0.5 py-2 px-5 rounded-xl transition-colors ${currentView === 'dashboard' ? 'text-[#e3000f]' : 'text-gray-400'}`}
        >
          <LayoutDashboard size={22} />
          <span className="text-[10px] font-bold">Accueil</span>
        </button>

        <button
          onClick={() => setCurrentView('mywork')}
          className={`flex flex-col items-center gap-0.5 py-2 px-5 rounded-xl transition-colors ${currentView === 'mywork' ? 'text-[#e3000f]' : 'text-gray-400'}`}
        >
          <Briefcase size={22} />
          <span className="text-[10px] font-bold">My Work</span>
        </button>

        <button
          onClick={() => setCurrentView('situation')}
          className={`flex flex-col items-center gap-0.5 py-2 px-5 rounded-xl transition-colors ${currentView === 'situation' ? 'text-[#e3000f]' : 'text-gray-400'}`}
        >
          <FileSpreadsheet size={22} />
          <span className="text-[10px] font-bold">Situation</span>
        </button>

        <button
          onClick={() => setCurrentView('units')}
          className={`flex flex-col items-center gap-0.5 py-2 px-5 rounded-xl transition-colors ${currentView === 'units' ? 'text-[#e3000f]' : 'text-gray-400'}`}
        >
          <Scale size={22} />
          <span className="text-[10px] font-bold">Unités</span>
        </button>
      </nav>
    </div>
  );
}
