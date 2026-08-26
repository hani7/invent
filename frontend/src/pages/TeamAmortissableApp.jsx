import React, { useState, useEffect, useRef } from 'react'
import {
  LogOut, LayoutDashboard, TrendingDown, Building2,
  CheckCircle2, FileText, BarChart3, Clock, Menu
} from 'lucide-react'
import PullToRefresh from 'react-simple-pull-to-refresh'
import { TeamAmortissableWorkPage } from './TeamAmortissableWorkPage'
import { TeamAmortissableBureauxPage } from './TeamAmortissableBureauxPage'
import api from '../api/axios'

export function TeamAmortissableApp() {
  const [username, setUsername]       = useState('Équipe')
  const [currentView, setCurrentView] = useState('dashboard')
  const [showMenu, setShowMenu]       = useState(false)
  const menuRef = useRef(null)

  const [stats, setStats] = useState({
    scansDay: 0, printsDay: 0, scansTotal: 0, printsTotal: 0
  })

  const loadStats = async () => {
    try {
      const res = await api.get('/users/me/')
      setStats(res.data)
    } catch(err) { console.error(err) }
  }

  useEffect(() => {
    const user = localStorage.getItem('team_username')
    if (user) setUsername(user)
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setShowMenu(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    if (currentView === 'dashboard') loadStats()
  }, [currentView])

  const handleLogout = () => {
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
    localStorage.removeItem('is_team')
    localStorage.removeItem('team_username')
    localStorage.removeItem('team_type')
    window.location.reload()
  }

  const navItems = [
    { id: 'dashboard',  icon: LayoutDashboard, label: 'Accueil'  },
    { id: 'amort',      icon: TrendingDown,    label: 'Amort.'   },
    { id: 'bureaux',    icon: Building2,       label: 'Bureaux'  },
  ]

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans pb-8">

      {/* Header */}
      <header className="bg-[#e3000f] text-white px-5 py-4 flex items-center justify-between shadow-md z-30 sticky top-0">
        <div className="flex items-center gap-3">
          <img src="/air.png" alt="Air Algérie" className="h-8 object-contain"/>
          <div>
            <p className="text-[10px] font-bold text-white/70 uppercase tracking-widest">Équipe</p>
            <p className="text-sm font-black leading-tight">AMORTISSABLE</p>
          </div>
        </div>

        <div className="relative" ref={menuRef}>
          <button onClick={() => setShowMenu(!showMenu)}
            className="p-2 bg-black/10 rounded-full hover:bg-black/20 transition-colors">
            <Menu size={20}/>
          </button>

          {showMenu && (
            <div className="absolute right-0 top-12 w-60 bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-50">
              <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/50">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Connecté en tant que</p>
                <p className="text-sm font-black text-gray-900 truncate">{username}</p>
                <p className="text-[10px] text-[#e3000f] font-bold">Équipe Amortissable</p>
              </div>
              <div className="flex flex-col p-2 gap-1">
                {navItems.map(n => (
                  <button key={n.id}
                    onClick={() => { setCurrentView(n.id); setShowMenu(false) }}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold transition-colors ${currentView === n.id ? 'bg-red-50 text-[#e3000f]' : 'text-gray-600 hover:bg-gray-100'}`}>
                    <n.icon size={18} className={currentView === n.id ? 'text-[#e3000f]' : 'text-gray-400'}/>
                    {n.label}
                  </button>
                ))}
                <div className="h-px bg-gray-100 my-1"/>
                <button onClick={handleLogout}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold text-red-600 hover:bg-red-50 transition-colors">
                  <LogOut size={18}/> Déconnexion
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Page title bar */}
      {currentView !== 'dashboard' && (
        <div className="bg-white px-5 py-3 border-b border-gray-100 shadow-sm">
          <h1 className="text-base font-black text-gray-900 flex items-center gap-2">
            {currentView === 'amort'   && <><TrendingDown size={18} className="text-[#e3000f]"/> Amortissable</>}
            {currentView === 'bureaux' && <><Building2    size={18} className="text-[#e3000f]"/> Bureaux</>}
          </h1>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden relative z-10">

        {/* ── Dashboard ── */}
        {currentView === 'dashboard' && (
          <PullToRefresh
            onRefresh={() => new Promise(resolve => { loadStats(); setTimeout(resolve, 800) })}
            pullingContent={<div className="text-center py-4 text-xs font-bold text-gray-500">Tirer pour rafraîchir...</div>}
            refreshingContent={<div className="text-center py-4 text-xs font-bold text-red-500">Mise à jour...</div>}
          >
            <div className="flex flex-col gap-6 px-5 pt-5 pb-28">
              {/* Welcome */}
              <div>
                <h1 className="text-2xl font-black text-gray-900 tracking-tight">Bonjour, {username} 👋</h1>
                <p className="text-sm font-medium text-gray-500 mt-1">Tableau de bord — Amortissable</p>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-2 gap-4">
                {[
                  { icon: CheckCircle2, label: 'Scans Auj.',       val: stats.scansDay,    color: 'blue'   },
                  { icon: FileText,     label: 'Impressions Auj.',  val: stats.printsDay,   color: 'orange' },
                  { icon: BarChart3,    label: 'Total Scans',       val: stats.scansTotal,  color: 'indigo' },
                  { icon: Clock,        label: 'Total Impressions', val: stats.printsTotal, color: 'gray'   },
                ].map(({ icon: Icon, label, val, color }) => (
                  <div key={label} className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm flex flex-col items-center justify-center text-center">
                    <div className={`w-12 h-12 bg-${color}-50 text-${color}-600 rounded-full flex items-center justify-center mb-3`}>
                      <Icon size={24}/>
                    </div>
                    <span className="text-2xl font-black text-gray-900 leading-none mb-1">{val}</span>
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">{label}</span>
                  </div>
                ))}
              </div>

              <div className="w-full h-px bg-gray-200/50"/>

              {/* Quick Actions */}
              <h2 className="text-sm font-bold text-gray-400 uppercase tracking-wider -mb-2">Actions Rapides</h2>
              <button onClick={() => setCurrentView('amort')}
                className="w-full bg-white border-2 border-gray-100 rounded-3xl p-6 flex items-center gap-5 shadow-sm hover:border-[#e3000f] hover:shadow-md transition-all">
                <div className="w-16 h-16 bg-red-50 text-[#e3000f] rounded-full flex items-center justify-center shrink-0">
                  <TrendingDown size={32}/>
                </div>
                <div className="text-left">
                  <h2 className="text-lg font-bold text-gray-900">Scanner Amortissable</h2>
                  <p className="text-xs text-gray-500 font-medium mt-1">Scanner et assigner un emplacement</p>
                </div>
              </button>

              <button onClick={() => setCurrentView('bureaux')}
                className="w-full bg-white border-2 border-gray-100 rounded-3xl p-6 flex items-center gap-5 shadow-sm hover:border-blue-500 hover:shadow-md transition-all">
                <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center shrink-0">
                  <Building2 size={32}/>
                </div>
                <div className="text-left">
                  <h2 className="text-lg font-bold text-gray-900">Gérer les Bureaux</h2>
                  <p className="text-xs text-gray-500 font-medium mt-1">Ajouter et consulter les bureaux</p>
                </div>
              </button>
            </div>
          </PullToRefresh>
        )}

        {/* ── Amortissable Work ── */}
        {currentView === 'amort' && (
          <TeamAmortissableWorkPage onScanSuccess={() => loadStats()}/>
        )}

        {/* ── Bureaux ── */}
        {currentView === 'bureaux' && (
          <TeamAmortissableBureauxPage/>
        )}
      </main>

      {/* Bottom Tab Bar */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg z-40 flex items-center justify-around px-2"
        style={{paddingBottom: 'env(safe-area-inset-bottom, 8px)'}}>
        {navItems.map(n => (
          <button key={n.id} onClick={() => setCurrentView(n.id)}
            className={`flex flex-col items-center gap-0.5 py-2 px-5 rounded-xl transition-colors ${currentView === n.id ? 'text-[#e3000f]' : 'text-gray-400'}`}>
            <n.icon size={22}/>
            <span className="text-[10px] font-bold">{n.label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
