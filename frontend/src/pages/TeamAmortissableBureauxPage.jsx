import React, { useState, useEffect, useCallback } from 'react'
import { Building2, Plus, Loader2, X, CheckCircle, RefreshCw, Briefcase } from 'lucide-react'
import api from '../api/axios'

// ─── Add Bureau Modal ─────────────────────────────────────────────────────────────
function AddBureauModal({ onClose, onSaved }) {
  const [designation, setDesignation] = useState('')
  const [fonction,    setFonction]    = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError]   = useState('')

  const handleSave = async () => {
    if (!designation.trim()) { setError('La désignation est obligatoire'); return }
    setSaving(true); setError('')
    try {
      const r = await api.post('/bureaux/', { designation: designation.trim(), fonction: fonction.trim() })
      onSaved(r.data); onClose()
    } catch(e) {
      setError(e.response?.data?.designation?.[0] || 'Erreur lors de la sauvegarde')
    }
    finally { setSaving(false) }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/50 backdrop-blur-sm">
      <div className="bg-white w-full rounded-t-3xl shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 bg-gray-200 rounded-full"/>
        </div>
        <div className="px-5 pb-8 pt-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black text-gray-900 flex items-center gap-2">
              <Building2 size={20} className="text-[#e3000f]"/> Nouveau bureau
            </h2>
            <button onClick={onClose} className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
              <X size={16}/>
            </button>
          </div>

          {/* Désignation */}
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Désignation *</label>
            <input autoFocus type="text" value={designation}
              onChange={e => { setDesignation(e.target.value); setError('') }}
              onKeyDown={e => e.key === 'Enter' && handleSave()}
              placeholder="Ex: Bureau 12, Hangar A..."
              className={`w-full px-4 py-3.5 border-2 rounded-2xl text-sm font-bold focus:outline-none transition-all ${error ? 'border-red-400' : 'border-gray-200 focus:border-[#e3000f]'}`}/>
            {error && <p className="text-xs text-red-600 font-bold mt-1">{error}</p>}
          </div>

          {/* Fonction (optionnel) */}
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">
              Fonction <span className="text-gray-400 font-normal">(optionnel)</span>
            </label>
            <input type="text" value={fonction} onChange={e => setFonction(e.target.value)}
              placeholder="Ex: Direction Technique..."
              className="w-full px-4 py-3.5 border-2 border-gray-200 rounded-2xl text-sm font-bold focus:outline-none focus:border-[#e3000f] transition-all"/>
          </div>

          <div className="flex gap-3">
            <button onClick={onClose} className="flex-1 py-3.5 bg-gray-100 text-gray-700 font-black rounded-2xl">
              Annuler
            </button>
            <button onClick={handleSave} disabled={saving || !designation.trim()}
              className="flex-1 py-3.5 bg-[#e3000f] text-white font-black rounded-2xl flex items-center justify-center gap-2 disabled:opacity-50">
              {saving ? <Loader2 size={18} className="animate-spin"/> : <CheckCircle size={18}/>}
              Ajouter
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────────
export function TeamAmortissableBureauxPage() {
  const [bureaux, setBureaux]   = useState([])
  const [loading, setLoading]   = useState(true)
  const [showAdd, setShowAdd]   = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try { const r = await api.get('/bureaux/'); setBureaux(r.data.results ?? r.data) }
    catch(e) { console.error(e) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const handleSaved = (saved) => {
    setBureaux(prev => [...prev, saved].sort((a,b) => a.designation.localeCompare(b.designation)))
  }

  const BUR_COLORS = ['#e3000f','#1d4ed8','#15803d','#9333ea','#d97706','#0891b2']

  return (
    <div className="flex flex-col h-full relative">

      {/* Header actions */}
      <div className="px-4 pt-3 pb-3 flex items-center justify-between border-b border-gray-100 bg-white">
        <p className="text-sm font-bold text-gray-500">
          {bureaux.length} bureau(x) enregistré(s)
        </p>
        <div className="flex gap-2">
          <button onClick={load} className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center">
            <RefreshCw size={16} className={loading ? 'animate-spin text-[#e3000f]' : 'text-gray-500'}/>
          </button>
          <button onClick={() => setShowAdd(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-[#e3000f] text-white font-black text-sm rounded-2xl">
            <Plus size={16}/> Ajouter
          </button>
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto px-4 pb-24 pt-3 space-y-2">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 size={28} className="animate-spin text-[#e3000f]"/>
          </div>
        ) : bureaux.length === 0 ? (
          <div className="flex flex-col items-center py-16">
            <Building2 size={48} className="text-gray-200 mb-3"/>
            <p className="text-gray-500 font-bold text-sm">Aucun bureau enregistré</p>
            <button onClick={() => setShowAdd(true)}
              className="mt-4 flex items-center gap-2 px-4 py-2.5 bg-[#e3000f] text-white font-black text-sm rounded-2xl">
              <Plus size={16}/> Créer le premier bureau
            </button>
          </div>
        ) : bureaux.map((b, idx) => {
          const color = BUR_COLORS[idx % BUR_COLORS.length]
          return (
            <div key={b.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0" style={{backgroundColor: color + '18'}}>
                <Building2 size={20} style={{color}}/>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-black text-gray-900 leading-tight">{b.designation}</p>
                {b.fonction && (
                  <p className="text-xs text-gray-400 font-medium mt-0.5 flex items-center gap-1">
                    <Briefcase size={10}/> {b.fonction}
                  </p>
                )}
                <p className="text-[10px] text-gray-300 mt-0.5">
                  {new Date(b.created_at).toLocaleDateString('fr-DZ')}
                </p>
              </div>
            </div>
          )
        })}
      </div>

      {showAdd && <AddBureauModal onClose={() => setShowAdd(false)} onSaved={handleSaved}/>}
    </div>
  )
}
