import React, { useState, useEffect, useCallback } from 'react'
import {
  Building2, Plus, Trash2, Loader2, X,
  Search, CheckCircle, MapPin, RefreshCw, Edit3,
  QrCode, FileText, Briefcase
} from 'lucide-react'
import api from '../api/axios'

// ─── Print A4 Fiche ─────────────────────────────────────────────────────────────
async function handlePrintA4(bureau) {
  // Fetch items located in this bureau
  let items = []
  try {
    const r = await api.get('/amortissable-items/', { params: { search: bureau.designation, located: '1', page_size: 2000 } })
    items = (r.data.results ?? r.data).filter(it => it.location === bureau.designation)
  } catch(e) { console.error(e) }

  const rows = items.map((it, i) => `
    <tr>
      <td style="padding:7px 10px;border-bottom:1px solid #e5e7eb;color:#6b7280;font-weight:700;font-size:11px;">${i+1}</td>
      <td style="padding:7px 10px;border-bottom:1px solid #e5e7eb;font-family:monospace;font-weight:700;color:#cc0000;font-size:11px;">${it.nomenclature}</td>
      <td style="padding:7px 10px;border-bottom:1px solid #e5e7eb;font-size:11px;color:#374151;">${it.designation}</td>
    </tr>`).join('')

  const win = window.open('', '_blank', 'width=900,height=1100')
  win.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8">
<style>
  @page { size: A4; margin: 1.5cm; }
  *{ box-sizing:border-box; -webkit-print-color-adjust:exact; print-color-adjust:exact; }
  body { font-family: Arial, sans-serif; color: #111; margin:0; }
  .header { display:flex; justify-content:space-between; align-items:flex-start; border-bottom: 3px solid #cc0000; padding-bottom: 14px; margin-bottom: 18px; }
  .header-left h1 { font-size:18px; font-weight:900; text-transform:uppercase; letter-spacing:0.04em; margin:0 0 4px; }
  .header-left p { margin:2px 0; color:#6b7280; font-size:12px; }
  .header-right img { height:38px; object-fit:contain; }
  table { width:100%; border-collapse:collapse; }
  th { background:#f9fafb; padding:9px 10px; font-size:10px; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; color:#6b7280; border-bottom:2px solid #e5e7eb; text-align:left; }
  .footer { margin-top:20px; font-size:10px; color:#9ca3af; text-align:center; border-top:1px solid #e5e7eb; padding-top:8px; }
</style></head><body>
<div class="header">
  <div class="header-left">
    <h1>Fiche Bureau — ${bureau.designation}</h1>
    ${bureau.fonction ? `<p>Fonction : <strong>${bureau.fonction}</strong></p>` : ''}
    <p>${items.length} équipement(s) amortissable(s)</p>
    <p>Date d'impression : ${new Date().toLocaleDateString('fr-DZ')}</p>
  </div>
  <div class="header-right">
    <img src="/logo-air-algerie.jpg" alt="Air Algerie" />
  </div>
</div>
${items.length === 0 ? '<p style="color:#6b7280;font-style:italic;text-align:center;padding:30px;">Aucun équipement localisé dans ce bureau.</p>' : `
<table>
  <thead><tr><th>N°</th><th>Nomenclature</th><th>Désignation</th></tr></thead>
  <tbody>${rows}</tbody>
</table>`}
<div class="footer">DMRA · AIR ALGÉRIE · DMRA INVENTORY 2026</div>
<script>window.onload=function(){setTimeout(function(){window.print();window.close();},600);}<\/script>
</body></html>`)
  win.document.close()
}

// ─── Print QR Code ───────────────────────────────────────────────────────────────
function handlePrintQR(bureau) {
  const qrData = `BUREAU: ${bureau.designation}${bureau.fonction ? '\nFonction: ' + bureau.fonction : ''}`
  const qrUrl  = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=4&data=${encodeURIComponent(qrData)}`
  const win = window.open('', '_blank', 'width=380,height=420')
  win.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8">
<style>
  @page { size: 80mm 100mm; margin: 0; }
  *{ box-sizing:border-box; -webkit-print-color-adjust:exact; print-color-adjust:exact; }
  body{ margin:0; padding:6mm; background:#fff; font-family:Arial,sans-serif; display:flex; flex-direction:column; align-items:center; }
  .title{ font-size:11pt; font-weight:900; color:#000; text-align:center; margin-bottom:3mm; letter-spacing:0.02em; }
  .sub{ font-size:8pt; color:#555; text-align:center; margin-bottom:4mm; }
  img{ width:55mm; height:55mm; display:block; }
  .logo{ height:8mm; margin-top:4mm; object-fit:contain; filter:brightness(0); }
</style></head><body>
<img src="/logo-air-algerie.jpg" class="logo" alt="" />
<div class="title" style="margin-top:3mm;">${bureau.designation}</div>
${bureau.fonction ? `<div class="sub">${bureau.fonction}</div>` : ''}
<img src="${qrUrl}" alt="QR" />
<div class="sub" style="margin-top:2mm;">Scannez pour identifier ce bureau</div>
<script>window.onload=function(){setTimeout(function(){window.print();window.close();},800);}<\/script>
</body></html>`)
  win.document.close()
}

// ─── Add / Edit Bureau Modal ─────────────────────────────────────────────────────
function BureauModal({ existing, onClose, onSaved }) {
  const [designation, setDesignation] = useState(existing?.designation || '')
  const [fonction,    setFonction]    = useState(existing?.fonction    || '')
  const [saving, setSaving] = useState(false)
  const [error, setError]   = useState('')

  const handleSave = async () => {
    if (!designation.trim()) { setError('La désignation est obligatoire'); return }
    setSaving(true); setError('')
    try {
      let r
      const payload = { designation: designation.trim(), fonction: fonction.trim() }
      if (existing) r = await api.put(`/bureaux/${existing.id}/`, payload)
      else          r = await api.post('/bureaux/', payload)
      onSaved(r.data, !!existing)
      onClose()
    } catch(e) {
      setError(e.response?.data?.designation?.[0] || e.response?.data?.detail || 'Erreur lors de la sauvegarde')
    }
    finally { setSaving(false) }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50 rounded-t-2xl">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center">
              <Building2 size={18} className="text-[#cc0000]"/>
            </div>
            <h2 className="text-base font-bold text-gray-900">
              {existing ? 'Modifier le bureau' : 'Ajouter un bureau'}
            </h2>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-100 hover:bg-gray-200"><X size={16}/></button>
        </div>
        <div className="p-6 space-y-4">
          {/* Désignation */}
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Désignation *</label>
            <input autoFocus type="text" value={designation}
              onChange={e => { setDesignation(e.target.value); setError('') }}
              onKeyDown={e => e.key==='Enter' && handleSave()}
              placeholder="Ex: Bureau 12, Hangar A, Salle 203..."
              className={`w-full px-4 py-3 border rounded-[12px] text-sm font-medium focus:outline-none focus:ring-4 transition-all ${error ? 'border-red-400 focus:ring-red-100' : 'border-gray-200 focus:ring-[#cc0000]/10 focus:border-[#cc0000]'}`}/>
            {error && <p className="text-xs text-red-600 font-medium mt-1.5">{error}</p>}
          </div>
          {/* Fonction (optionnel) */}
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">
              Fonction <span className="text-gray-400 font-normal">(optionnel)</span>
            </label>
            <input type="text" value={fonction} onChange={e => setFonction(e.target.value)}
              placeholder="Ex: Direction Technique, Atelier Moteurs..."
              className="w-full px-4 py-3 border border-gray-200 rounded-[12px] text-sm font-medium focus:outline-none focus:ring-4 focus:ring-[#cc0000]/10 focus:border-[#cc0000] transition-all"/>
          </div>
          <div className="flex gap-3 pt-1">
            <button onClick={onClose} className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-[12px] transition-colors">Annuler</button>
            <button onClick={handleSave} disabled={saving||!designation.trim()}
              className="flex-1 py-3 bg-[#cc0000] hover:bg-[#a30000] text-white font-bold rounded-[12px] disabled:opacity-50 flex items-center justify-center gap-2 transition-colors">
              {saving ? <Loader2 size={16} className="animate-spin"/> : <CheckCircle size={16}/>}
              {existing ? 'Modifier' : 'Ajouter'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Confirm Delete Modal ─────────────────────────────────────────────────────────
function ConfirmDeleteModal({ bureau, onClose, onConfirm, loading }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 p-6" onClick={e => e.stopPropagation()}>
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center shrink-0">
            <Trash2 size={20} className="text-[#cc0000]"/>
          </div>
          <div>
            <h2 className="font-bold text-gray-900">Supprimer ce bureau ?</h2>
            <p className="text-sm text-gray-500 mt-0.5 font-medium">« {bureau.designation} »</p>
          </div>
        </div>
        <p className="text-sm text-gray-400 mb-6">Cette action est irréversible.</p>
        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 font-bold rounded-[12px] transition-colors">Annuler</button>
          <button onClick={onConfirm} disabled={loading}
            className="flex-1 py-3 bg-[#cc0000] hover:bg-[#a30000] text-white font-bold rounded-[12px] flex items-center justify-center gap-2 disabled:opacity-50 transition-colors">
            {loading ? <Loader2 size={16} className="animate-spin"/> : <Trash2 size={16}/>} Supprimer
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Bureau Card ─────────────────────────────────────────────────────────────────
const BUR_COLORS = ['#cc0000','#1d4ed8','#15803d','#9333ea','#d97706','#0891b2','#db2777','#0d9488']

function BureauCard({ bureau, idx, onEdit, onDelete }) {
  const color = BUR_COLORS[idx % BUR_COLORS.length]
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 flex flex-col overflow-hidden">
      {/* Color top strip */}
      <div className="h-1.5 w-full" style={{backgroundColor: color}}/>

      {/* Content */}
      <div className="flex-1 p-4">
        <div className="flex items-start gap-3 mb-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5" style={{backgroundColor: color + '18'}}>
            <Building2 size={18} style={{color}}/>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-black text-gray-900 leading-tight break-words">{bureau.designation}</p>
            {bureau.fonction && (
              <p className="text-xs text-gray-400 font-medium mt-1 flex items-center gap-1">
                <Briefcase size={10}/> {bureau.fonction}
              </p>
            )}
          </div>
        </div>
        <p className="text-[10px] text-gray-300 font-medium">
          {new Date(bureau.created_at).toLocaleDateString('fr-DZ')}
        </p>
      </div>

      {/* Action buttons */}
      <div className="border-t border-gray-50 grid grid-cols-3 divide-x divide-gray-50">
        <button onClick={() => onEdit(bureau)}
          className="flex items-center justify-center gap-1.5 py-2.5 text-[11px] font-bold text-gray-500 hover:bg-blue-50 hover:text-blue-600 transition-colors">
          <Edit3 size={13}/> Modifier
        </button>
        <button onClick={() => handlePrintQR(bureau)}
          className="flex items-center justify-center gap-1.5 py-2.5 text-[11px] font-bold text-gray-500 hover:bg-purple-50 hover:text-purple-600 transition-colors">
          <QrCode size={13}/> QR Code
        </button>
        <button onClick={() => handlePrintA4(bureau)}
          className="flex items-center justify-center gap-1.5 py-2.5 text-[11px] font-bold text-gray-500 hover:bg-red-50 hover:text-[#cc0000] transition-colors">
          <FileText size={13}/> Fiche A4
        </button>
      </div>

      {/* Delete button (full width bottom) */}
      <button onClick={() => onDelete(bureau)}
        className="flex items-center justify-center gap-1.5 py-2 text-[10px] font-bold text-gray-300 hover:bg-red-50 hover:text-[#cc0000] transition-colors border-t border-gray-50">
        <Trash2 size={11}/> Supprimer
      </button>
    </div>
  )
}

// ─── Main Bureaux Page ───────────────────────────────────────────────────────────
export function EmplacementPage() {
  const [bureaux, setBureaux]   = useState([])
  const [loading, setLoading]   = useState(true)
  const [search, setSearch]     = useState('')
  const [showAdd, setShowAdd]   = useState(false)
  const [editItem, setEditItem] = useState(null)
  const [delItem, setDelItem]   = useState(null)
  const [deleting, setDeleting] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try { const r = await api.get('/bureaux/'); setBureaux(r.data.results ?? r.data) }
    catch(e){ console.error(e) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { load() }, [load])

  const handleSaved = (saved, isEdit) => {
    if (isEdit) {
      setBureaux(prev => prev.map(b => b.id === saved.id ? saved : b))
    } else {
      setBureaux(prev => [...prev, saved].sort((a,b) => a.designation.localeCompare(b.designation)))
    }
  }

  const handleDelete = async () => {
    if (!delItem) return
    setDeleting(true)
    try {
      await api.delete(`/bureaux/${delItem.id}/`)
      setBureaux(prev => prev.filter(b => b.id !== delItem.id))
      setDelItem(null)
    } catch(e){ console.error(e) }
    finally { setDeleting(false) }
  }

  const filtered = bureaux.filter(b =>
    search === '' ||
    b.designation.toLowerCase().includes(search.toLowerCase()) ||
    (b.fonction||'').toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="w-full px-[20px] py-8 space-y-6">

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-[28px] font-bold text-gray-900 tracking-tight flex items-center gap-3">
            <MapPin size={28} className="text-[#cc0000]"/> BUREAUX
          </h1>
          <p className="text-sm text-gray-400 mt-0.5">
            {bureaux.length} bureau(x) enregistré(s) — Modifier · Imprimer QR · Fiche A4
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={load} className="p-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 transition-colors">
            <RefreshCw size={18} className={loading ? 'animate-spin text-[#cc0000]' : 'text-gray-600'}/>
          </button>
          <button onClick={() => setShowAdd(true)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#cc0000] hover:bg-[#a30000] text-white font-bold text-sm transition-colors shadow-md">
            <Plus size={18}/> Ajouter un bureau
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-md group">
        <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#cc0000] transition-colors"/>
        <input type="text" value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Rechercher un bureau ou fonction..."
          className="w-full pl-12 pr-4 py-3 bg-white border border-gray-200 rounded-[14px] text-sm font-medium focus:outline-none focus:ring-4 focus:ring-[#cc0000]/10 focus:border-[#cc0000] transition-all shadow-sm"/>
        {search && <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"><X size={14}/></button>}
      </div>

      {/* Cards grid — 6 per row */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={32} className="animate-spin text-[#cc0000]"/>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center py-20 bg-white rounded-2xl border border-gray-100">
          <Building2 size={48} className="text-gray-200 mb-4"/>
          <p className="text-gray-500 font-bold">Aucun bureau</p>
          {bureaux.length === 0 && (
            <button onClick={() => setShowAdd(true)} className="mt-4 flex items-center gap-2 px-4 py-2 bg-[#cc0000] text-white text-sm font-bold rounded-xl">
              <Plus size={16}/> Ajouter le premier bureau
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {filtered.map((b, idx) => (
            <BureauCard
              key={b.id} bureau={b} idx={idx}
              onEdit={setEditItem}
              onDelete={setDelItem}
            />
          ))}
        </div>
      )}

      {/* Count */}
      {!loading && bureaux.length > 0 && (
        <p className="text-xs text-gray-400 text-center font-medium">
          {filtered.length} bureau(x) affiché(s) sur {bureaux.length} total
        </p>
      )}

      {/* Modals */}
      {showAdd  && <BureauModal onClose={() => setShowAdd(false)} onSaved={handleSaved}/>}
      {editItem && <BureauModal existing={editItem} onClose={() => setEditItem(null)} onSaved={handleSaved}/>}
      {delItem  && <ConfirmDeleteModal bureau={delItem} onClose={() => setDelItem(null)} onConfirm={handleDelete} loading={deleting}/>}
    </div>
  )
}
