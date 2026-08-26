import React, { useState, useEffect, useCallback, useRef } from 'react'
import {
  Upload, Search, Loader2, TrendingDown,
  MapPin, Package, Printer, X, Edit3,
  CheckCircle, Clock, RefreshCw, Trash2,
  FileSpreadsheet, ChevronLeft, ChevronRight
} from 'lucide-react'
import api from '../api/axios'

const PAGE_SIZE = 50

// ─── Print ticket 45x58mm (airalgerie1 model) ──────────────────────────────────
async function handlePrintTicket(item, onPrinted) {
  const win = window.open('', '_blank', 'width=420,height=520')
  const dateStr = item.date_acquisition
    ? new Date(item.date_acquisition).toLocaleDateString('fr-DZ')
    : ''
  const qrData = `AIR ALGERIE - DMRA\n${item.designation}\n${item.nomenclature}\n${dateStr}`
  const qrUrl  = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&margin=2&data=${encodeURIComponent(qrData)}`
  win.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8">
<style>
@import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;700;900&display=swap');
@page { size: 45mm 58mm; margin: 0; }
*{ box-sizing:border-box; -webkit-print-color-adjust:exact; print-color-adjust:exact; }
body{ margin:0; padding:0; background:#fff; font-family:'Poppins',Arial,sans-serif; }
.pl{ width:45mm; height:58mm; background:#fff; position:relative; overflow:hidden; padding:3mm 4mm; display:flex; flex-direction:column; }
.pl-head{ display:flex; flex-direction:row; justify-content:flex-end; align-items:center; gap:0; margin-bottom:3mm; width:100%; transform:translateX(2mm); }
.pl-brand{ font-size:9pt; font-weight:900; color:#000; letter-spacing:0.02em; white-space:nowrap; line-height:1; margin-right:-1mm; }
.pl-logo{ height:9mm; width:14mm; background-image:url('/logo-air-algerie.jpg'); background-size:contain; background-repeat:no-repeat; background-position:center; flex-shrink:0; mix-blend-mode:multiply; margin-left:-1mm; }
.pl-desig{ font-size:6pt; font-weight:700; color:#000; margin-bottom:2mm; line-height:1.25; word-break:break-word; flex:1; }
.pl-code{ font-size:7.5pt; font-weight:900; color:#000; letter-spacing:0.01em; margin-bottom:2mm; }
.pl-qr{ display:flex; justify-content:center; }
.pl-qr img{ width:22mm; height:22mm; }
</style></head><body>
<div class="pl">
  <div class="pl-head"><span class="pl-brand">AIR ALG&Eacute;RIE</span><div class="pl-logo"></div></div>
  <div class="pl-desig">${item.designation}</div>
  <div class="pl-code">${item.nomenclature}</div>
  <div class="pl-qr"><img src="${qrUrl}" alt="QR" /></div>
</div>
<script>window.onload=function(){setTimeout(function(){window.print();window.close();},800);}<\/script>
</body></html>`)
  win.document.close()
  // Mark as printed in DB
  try {
    const r = await api.post(`/amortissable-items/${item.id}/mark_printed/`)
    onPrinted && onPrinted(r.data)
  } catch(e) { console.error(e) }
}

// ─── Edit Location Modal ────────────────────────────────────────────────────────
function EditLocationModal({ item, onClose, onSave }) {
  const [loc, setLoc] = useState(item.location || '')
  const [saving, setSaving] = useState(false)
  const handleSave = async () => {
    if (!loc.trim()) return
    setSaving(true)
    try {
      const res = await api.post(`/amortissable-items/${item.id}/scan/`, { location: loc.trim() })
      onSave(res.data); onClose()
    } catch (e) { console.error(e) }
    finally { setSaving(false) }
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50 rounded-t-2xl">
          <div>
            <h2 className="text-base font-bold text-gray-900">Assigner un emplacement</h2>
            <p className="text-xs text-gray-400 mt-0.5 font-mono">{item.nomenclature}</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-100 hover:bg-gray-200"><X size={16}/></button>
        </div>
        <div className="p-6 space-y-4">
          <input autoFocus type="text" value={loc} onChange={e => setLoc(e.target.value)}
            onKeyDown={e => e.key==='Enter' && handleSave()}
            placeholder="Ex: Bureau 12, Hangar A, Atelier..."
            className="w-full px-4 py-3 border border-gray-200 rounded-[12px] text-sm font-medium focus:outline-none focus:ring-4 focus:ring-[#cc0000]/10 focus:border-[#cc0000] transition-all"/>
          <div className="flex gap-3">
            <button onClick={onClose} className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-[12px] transition-colors">Annuler</button>
            <button onClick={handleSave} disabled={saving||!loc.trim()}
              className="flex-1 py-3 bg-[#cc0000] hover:bg-[#a30000] text-white font-bold rounded-[12px] disabled:opacity-50 flex items-center justify-center gap-2 transition-colors">
              {saving ? <Loader2 size={16} className="animate-spin"/> : <CheckCircle size={16}/>} Enregistrer
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Confirm Vider Modal ────────────────────────────────────────────────────────
function ConfirmViderModal({ count, onClose, onConfirm, loading }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4 p-6" onClick={e => e.stopPropagation()}>
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center shrink-0">
            <Trash2 size={20} className="text-[#cc0000]"/>
          </div>
          <div>
            <h2 className="font-bold text-gray-900">Vider la base de données ?</h2>
            <p className="text-sm text-gray-500 mt-0.5">{count.toLocaleString('fr-DZ')} articles seront supprimés</p>
          </div>
        </div>
        <p className="text-sm text-gray-500 mb-6">Cette action est irréversible. Les emplacements assignés seront perdus.</p>
        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 font-bold rounded-[12px] transition-colors">Annuler</button>
          <button onClick={onConfirm} disabled={loading}
            className="flex-1 py-3 bg-[#cc0000] hover:bg-[#a30000] text-white font-bold rounded-[12px] flex items-center justify-center gap-2 disabled:opacity-50 transition-colors">
            {loading ? <Loader2 size={16} className="animate-spin"/> : <Trash2 size={16}/>} Vider
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Format helpers ─────────────────────────────────────────────────────────────
function fmtDate(dt) {
  if (!dt) return '—'
  return new Date(dt).toLocaleDateString('fr-DZ')
}
function fmtTime(dt) {
  if (!dt) return '—'
  return new Date(dt).toLocaleTimeString('fr-DZ', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

// ─── Main Amortissable Page ─────────────────────────────────────────────────────
export function AmortissablePage() {
  const [items, setItems]         = useState([])
  const [stats, setStats]         = useState([])
  const [loading, setLoading]     = useState(false)
  const [importing, setImporting] = useState(false)
  const [importMsg, setImportMsg] = useState('')
  const [search, setSearch]       = useState('')
  const [selectedUnite, setSelectedUnite] = useState('')
  const [locatedFilter, setLocatedFilter] = useState('')
  const [page, setPage]           = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [editItem, setEditItem]   = useState(null)
  const [showVider, setShowVider] = useState(false)
  const [viding, setViding]       = useState(false)
  const fileInputRef              = useRef()

  // ── Scroll refs ──
  const tableRef  = useRef(null)
  const mirrorRef = useRef(null)
  const syncing   = useRef(false)
  const [tableScrollWidth, setTableScrollWidth] = useState(0)

  const onTableScroll = () => {
    if (syncing.current) return
    syncing.current = true
    if (mirrorRef.current) mirrorRef.current.scrollLeft = tableRef.current.scrollLeft
    syncing.current = false
  }
  const onMirrorScroll = () => {
    if (syncing.current) return
    syncing.current = true
    if (tableRef.current) tableRef.current.scrollLeft = mirrorRef.current.scrollLeft
    syncing.current = false
  }
  const scroll = (dir) => {
    const el = tableRef.current
    if (el) el.scrollLeft += dir * 400
  }

  useEffect(() => {
    if (tableRef.current) setTableScrollWidth(tableRef.current.scrollWidth)
  }, [items])

  const loadStats = useCallback(async () => {
    try { const r = await api.get('/amortissable-items/stats/'); setStats(r.data) }
    catch(e){ console.error(e) }
  }, [])

  const loadItems = useCallback(async (pg = 1) => {
    setLoading(true)
    try {
      const params = { page: pg, page_size: PAGE_SIZE }
      if (selectedUnite)  params.unite   = selectedUnite
      if (locatedFilter)  params.located = locatedFilter
      if (search.trim())  params.search  = search.trim()
      const res = await api.get('/amortissable-items/', { params })
      const d = res.data
      setItems(d.results ?? d)
      setTotalCount(d.count ?? d.length)
    } catch(e){ console.error(e) }
    finally { setLoading(false) }
  }, [selectedUnite, locatedFilter, search])

  useEffect(() => { loadStats() }, [loadStats])
  useEffect(() => { setPage(1); loadItems(1) }, [selectedUnite, locatedFilter])
  useEffect(() => {
    const t = setTimeout(() => { setPage(1); loadItems(1) }, 400)
    return () => clearTimeout(t)
  }, [search])

  const handleImport = async (e) => {
    const file = e.target.files[0]; if (!file) return
    setImporting(true); setImportMsg(`Import de "${file.name}"...`)
    const fd = new FormData(); fd.append('file', file)
    try {
      const r = await api.post('/amortissable-items/import_excel/', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      setImportMsg(`✅ ${r.data.created} créés, ${r.data.updated} mis à jour — Total: ${r.data.total}`)
      loadItems(1); loadStats()
    } catch(err) { setImportMsg(`❌ ${err.response?.data?.error || err.message}`) }
    finally { setImporting(false); if(fileInputRef.current) fileInputRef.current.value = '' }
  }

  const handleVider = async () => {
    setViding(true)
    try {
      let deleted = 0
      while (true) {
        const r = await api.get('/amortissable-items/', { params: { page_size: 100, page: 1 } })
        const rows = r.data.results ?? r.data
        if (!rows || rows.length === 0) break
        await Promise.all(rows.map(it => api.delete(`/amortissable-items/${it.id}/`)))
        deleted += rows.length
      }
      setItems([]); setTotalCount(0); setStats([]); setShowVider(false)
      setImportMsg(`✅ Base vidée — ${deleted} articles supprimés`)
    } catch(e) { setImportMsg(`❌ Erreur lors de la suppression`) }
    finally { setViding(false) }
  }

  const exportToExcel = async () => {
    if (totalCount === 0) return
    try {
      setImportMsg('📊 Export en cours...')
      const allItems = []
      const pages = Math.ceil(totalCount / 200)
      for (let pg = 1; pg <= pages; pg++) {
        const params = { page: pg, page_size: 200 }
        if (selectedUnite)  params.unite   = selectedUnite
        if (locatedFilter)  params.located = locatedFilter
        if (search.trim())  params.search  = search.trim()
        const r = await api.get('/amortissable-items/', { params })
        const d = r.data; allItems.push(...(d.results ?? d))
      }
      const XLSX = await import('xlsx')
      const rows = allItems.map((it, i) => ({
        'N°': i + 1,
        'Nomenclature': it.nomenclature,
        'Désignation': it.designation,
        'Unité': it.unite,
        'Date Acquisition': it.date_acquisition || '',
        'Emplacement': it.location || '',
        'Statut': it.is_located ? 'Localisé' : 'Non localisé',
        'Dern. Date Scan': fmtDate(it.scanned_at),
        'Dern. Heure Scan': fmtTime(it.scanned_at),
        'Scanné par': it.scanned_by_name || '',
        'Imprimé par': it.printed_by_name || '',
        'Date Impression': it.printed_at ? fmtDate(it.printed_at) : '',
      }))
      const ws = XLSX.utils.json_to_sheet(rows)
      const wb = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(wb, ws, 'Amortissable')
      XLSX.writeFile(wb, `Amortissable_${new Date().toISOString().slice(0,10)}.xlsx`)
      setImportMsg(`✅ Export terminé — ${allItems.length} articles`)
    } catch(e) { setImportMsg(`❌ Erreur export: ${e.message}`) }
  }

  const handleItemUpdated = (upd) => {
    setItems(prev => prev.map(it => it.id === upd.id ? upd : it))
    loadStats()
  }

  const totalPages = Math.ceil(totalCount / PAGE_SIZE)
  const BUR_COLORS = ['#cc0000','#1d4ed8','#15803d','#9333ea','#d97706','#0891b2']

  // Column style helpers (matching InventoryPage exactly)
  const thScan  = "px-5 py-4 text-[11px] font-bold text-orange-500 uppercase tracking-widest border-l border-gray-200 bg-orange-50/20 whitespace-nowrap"
  const thPrint = "px-5 py-4 text-[11px] font-bold text-purple-600 uppercase tracking-widest border-l border-gray-200 bg-purple-50/20 whitespace-nowrap"
  const thBlue  = "px-5 py-4 text-[11px] font-bold text-blue-600 uppercase tracking-widest border-l border-gray-200 bg-blue-50/20 whitespace-nowrap"

  return (
    <div className="w-full px-[20px] py-8 space-y-6">

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-[28px] font-bold text-gray-900 tracking-tight flex items-center gap-3">
            <TrendingDown size={28} className="text-[#cc0000]"/> AMORTISSABLE
          </h1>
          <p className="text-sm text-gray-400 mt-0.5">Import Excel · Localisation · Impression étiquettes 45×58mm</p>
        </div>
        <div className="flex gap-2 items-center flex-wrap justify-end">
          <button onClick={() => { loadItems(page); loadStats() }} className="p-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 transition-colors" title="Rafraîchir">
            <RefreshCw size={18} className={loading ? 'animate-spin text-[#cc0000]' : 'text-gray-600'}/>
          </button>
          {totalCount > 0 && (
            <button onClick={() => setShowVider(true)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gray-100 hover:bg-red-50 hover:text-[#cc0000] text-gray-700 font-bold text-sm transition-colors border border-gray-200">
              <Trash2 size={16}/> Vider
            </button>
          )}
          {totalCount > 0 && (
            <button onClick={exportToExcel}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold text-sm transition-colors shadow-md">
              <FileSpreadsheet size={16}/> Exporter en Excel
            </button>
          )}
          <label className="cursor-pointer flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#cc0000] hover:bg-[#a30000] text-white font-bold text-sm transition-colors shadow-md">
            {importing ? <Loader2 size={18} className="animate-spin"/> : <Upload size={18}/>}
            Importer Excel
            <input ref={fileInputRef} type="file" accept=".xlsx,.xls" className="hidden" onChange={handleImport}/>
          </label>
        </div>
      </div>

      {/* Status message */}
      {importMsg && (
        <div className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium ${importMsg.startsWith('✅') ? 'bg-green-50 text-green-700 border border-green-200' : importMsg.startsWith('❌') ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-blue-50 text-blue-700 border border-blue-200'}`}>
          {(importing || importMsg.startsWith('📊')) && <Loader2 size={16} className="animate-spin"/>}
          {importMsg}
          {!importing && <button onClick={() => setImportMsg('')} className="ml-auto"><X size={14}/></button>}
        </div>
      )}

      {/* Unite Stats */}
      {stats.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <button onClick={() => setSelectedUnite('')}
            className={`text-left p-4 rounded-2xl border-2 transition-all ${!selectedUnite ? 'border-gray-900 bg-gray-900 text-white' : 'border-gray-100 bg-white hover:border-gray-300'}`}>
            <p className={`text-xs font-bold uppercase tracking-wider mb-1 ${!selectedUnite ? 'text-gray-300' : 'text-gray-400'}`}>Toutes unités</p>
            <p className={`text-2xl font-black ${!selectedUnite ? 'text-white' : 'text-gray-900'}`}>{stats.reduce((s,u)=>s+u.total,0).toLocaleString('fr-DZ')}</p>
            <p className={`text-xs mt-1 ${!selectedUnite ? 'text-gray-300' : 'text-gray-400'}`}>{stats.reduce((s,u)=>s+u.located,0).toLocaleString('fr-DZ')} localisés</p>
          </button>
          {stats.map((u,idx)=>{
            const color=BUR_COLORS[idx%BUR_COLORS.length], pct=u.total>0?Math.round(u.located/u.total*100):0, active=selectedUnite===u.unite
            return (
              <button key={u.unite} onClick={()=>setSelectedUnite(active?'':u.unite)}
                className={`text-left p-4 rounded-2xl border-2 transition-all ${active?'border-[#cc0000] bg-red-50':'border-gray-100 bg-white hover:border-gray-200'}`}>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1 truncate">{u.unite}</p>
                <p className="text-2xl font-black text-gray-900">{u.total.toLocaleString('fr-DZ')}</p>
                <div className="mt-2">
                  <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden"><div className="h-full rounded-full" style={{width:`${pct}%`,backgroundColor:color}}/></div>
                  <p className="text-xs text-gray-400 mt-1">{u.located}/{u.total} · {pct}%</p>
                </div>
              </button>
            )
          })}
        </div>
      )}

      {/* Filters */}
      <div className="flex gap-3 flex-wrap items-center">
        <div className="relative flex-1 min-w-[200px] group">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#cc0000] transition-colors"/>
          <input type="text" placeholder="Nomenclature, désignation, emplacement..." value={search} onChange={e=>setSearch(e.target.value)}
            className="w-full pl-12 pr-4 py-3 bg-white border border-gray-200 rounded-[14px] text-sm font-medium focus:outline-none focus:ring-4 focus:ring-[#cc0000]/10 focus:border-[#cc0000] transition-all shadow-sm"/>
          {search && <button onClick={()=>setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"><X size={14}/></button>}
        </div>
        <div className="flex gap-2">
          {[['','Tous'],['1','✅ Localisés'],['0','⏳ Non localisés']].map(([val,label])=>(
            <button key={val} onClick={()=>setLocatedFilter(val)}
              className={`px-4 py-3 rounded-[14px] text-sm font-bold transition-all ${locatedFilter===val?'bg-gray-900 text-white':'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Count + Pagination top */}
      <div className="flex items-center justify-between px-1">
        <p className="text-sm text-gray-400 font-medium">{totalCount.toLocaleString('fr-DZ')} article(s){selectedUnite&&` · ${selectedUnite}`}</p>
        {totalPages>1 && (
          <div className="flex items-center gap-2">
            <button disabled={page<=1} onClick={()=>{const p=page-1;setPage(p);loadItems(p)}} className="px-3 py-1.5 text-sm font-bold bg-white border border-gray-200 rounded-lg disabled:opacity-40">←</button>
            <span className="text-sm font-bold text-gray-600">Page {page}/{totalPages}</span>
            <button disabled={page>=totalPages} onClick={()=>{const p=page+1;setPage(p);loadItems(p)}} className="px-3 py-1.5 text-sm font-bold bg-white border border-gray-200 rounded-lg disabled:opacity-40">→</button>
          </div>
        )}
      </div>

      {/* ── Horizontal scroll bar with red arrows ── */}
      {items.length>0 && (
        <div className="flex items-center gap-2 sticky top-0 z-20 bg-white py-1 px-3 rounded-xl border border-gray-100 shadow-sm">
          <button onClick={()=>scroll(-1)} className="shrink-0 w-7 h-7 rounded-full bg-[#cc0000] hover:bg-[#aa0000] active:scale-90 text-white flex items-center justify-center shadow transition-all">
            <ChevronLeft size={16} strokeWidth={2.5}/>
          </button>
          <div ref={mirrorRef} onScroll={onMirrorScroll}
            className="flex-1 overflow-x-auto [&::-webkit-scrollbar]:h-[6px] [&::-webkit-scrollbar-track]:bg-gray-100 [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#cc0000] [&::-webkit-scrollbar-thumb]:rounded-full">
            <div style={{width:tableScrollWidth,height:1}}/>
          </div>
          <button onClick={()=>scroll(1)} className="shrink-0 w-7 h-7 rounded-full bg-[#cc0000] hover:bg-[#aa0000] active:scale-90 text-white flex items-center justify-center shadow transition-all">
            <ChevronRight size={16} strokeWidth={2.5}/>
          </button>
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-20"><Loader2 size={32} className="animate-spin text-[#cc0000]"/></div>
        ) : items.length===0 ? (
          <div className="flex flex-col items-center py-20">
            <Package size={48} className="text-gray-200 mb-4"/>
            <p className="text-gray-500 font-bold">Aucun article</p>
            {totalCount===0 && <p className="text-gray-400 text-sm mt-1">Importez nomenclature_07.xlsx pour commencer</p>}
          </div>
        ) : (
          <div ref={tableRef} onScroll={onTableScroll} className="overflow-x-auto [&::-webkit-scrollbar]:hidden">
            <table className="w-full text-left border-collapse whitespace-nowrap">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="px-5 py-4 w-12 text-center text-[11px] font-bold text-gray-400 uppercase tracking-widest">N°</th>
                  <th className="px-5 py-4 text-[11px] font-bold text-gray-500 uppercase tracking-widest">NOMENCLATURE</th>
                  <th className="px-5 py-4 text-[11px] font-bold text-gray-500 uppercase tracking-widest">DÉSIGNATION</th>
                  <th className="px-5 py-4 text-[11px] font-bold text-gray-500 uppercase tracking-widest">UNITÉ</th>
                  <th className="px-5 py-4 text-[11px] font-bold text-gray-500 uppercase tracking-widest">DATE ACQ.</th>
                  <th className="px-5 py-4 text-[11px] font-bold text-gray-500 uppercase tracking-widest">EMPLACEMENT</th>
                  <th className="px-5 py-4 text-[11px] font-bold text-gray-500 uppercase tracking-widest">STATUT</th>
                  <th className={thScan}>DERN. DATE SCAN</th>
                  <th className={thScan}>DERN. HEURE SCAN</th>
                  <th className={thBlue}>SCANNÉ PAR</th>
                  <th className={thPrint}>IMPRIMÉ PAR</th>
                  <th className="px-5 py-4 text-[11px] font-bold text-gray-500 uppercase tracking-widest text-right">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {items.map((item,idx)=>(
                  <tr key={item.id} className="hover:bg-red-50/30 transition-colors group">
                    <td className="px-5 py-3.5 text-center text-[12px] font-bold text-gray-400 border-r border-gray-50 bg-gray-50/30">{(page-1)*PAGE_SIZE+idx+1}</td>
                    <td className="px-5 py-3.5"><span className="font-mono text-sm font-bold text-[#cc0000]">{item.nomenclature}</span></td>
                    <td className="px-5 py-3.5 max-w-[200px]"><p className="text-sm font-semibold text-gray-900 truncate">{item.designation}</p></td>
                    <td className="px-5 py-3.5"><span className="text-xs font-bold px-2 py-1 bg-blue-50 text-blue-700 rounded-full">{item.unite||'—'}</span></td>
                    <td className="px-5 py-3.5 text-sm text-gray-500">{item.date_acquisition?new Date(item.date_acquisition).toLocaleDateString('fr-DZ'):'—'}</td>
                    <td className="px-5 py-3.5">
                      {item.location
                        ?<span className="flex items-center gap-1 text-sm font-bold text-gray-800"><MapPin size={13} className="text-green-500 shrink-0"/>{item.location}</span>
                        :<span className="text-xs text-gray-300 italic">Non assigné</span>}
                    </td>
                    <td className="px-5 py-3.5">
                      {item.is_located
                        ?<span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-green-100 text-green-700"><CheckCircle size={10}/> LOCALISÉ</span>
                        :<span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700"><Clock size={10}/> NON LOCALISÉ</span>}
                    </td>
                    {/* Orange scan columns */}
                    <td className="px-5 py-3.5 border-l border-gray-200 bg-orange-50/10 text-[12px] text-orange-700 font-bold">{fmtDate(item.scanned_at)}</td>
                    <td className="px-5 py-3.5 border-l border-gray-200 bg-orange-50/10 text-[12px] text-orange-700 font-bold">{fmtTime(item.scanned_at)}</td>
                    {/* Blue scanned by */}
                    <td className="px-5 py-3.5 border-l border-gray-200 bg-blue-50/10 text-[12px] text-blue-600 font-bold">{item.scanned_by_name||'—'}</td>
                    {/* Purple printed by */}
                    <td className="px-5 py-3.5 border-l border-gray-200 bg-purple-50/10 text-[12px] text-purple-600 font-bold">{item.printed_by_name||'—'}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1.5 flex">
                        <button onClick={()=>setEditItem(item)} className="p-2 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-lg transition-colors" title="Modifier emplacement">
                          <Edit3 size={15}/>
                        </button>
                        <button onClick={()=>handlePrintTicket(item, handleItemUpdated)} className="p-2 bg-red-50 hover:bg-red-100 text-[#cc0000] rounded-lg transition-colors" title="Imprimer étiquette 45x58mm">
                          <Printer size={15}/>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination bottom */}
      {totalPages>1 && (
        <div className="flex justify-center gap-2">
          <button disabled={page<=1} onClick={()=>{const p=page-1;setPage(p);loadItems(p)}} className="px-4 py-2 text-sm font-bold bg-white border border-gray-200 rounded-xl disabled:opacity-40">← Précédent</button>
          <span className="px-4 py-2 text-sm font-bold text-gray-500">Page {page}/{totalPages}</span>
          <button disabled={page>=totalPages} onClick={()=>{const p=page+1;setPage(p);loadItems(p)}} className="px-4 py-2 text-sm font-bold bg-white border border-gray-200 rounded-xl disabled:opacity-40">Suivant →</button>
        </div>
      )}

      {editItem && <EditLocationModal item={editItem} onClose={()=>setEditItem(null)} onSave={handleItemUpdated}/>}
      {showVider && <ConfirmViderModal count={totalCount} onClose={()=>setShowVider(false)} onConfirm={handleVider} loading={viding}/>}
    </div>
  )
}

