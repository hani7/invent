import React, { useState, useEffect, useCallback, useRef } from 'react'
import {
  Search, Loader2, X, CheckCircle, MapPin,
  Clock, QrCode, ChevronLeft, ChevronRight, Building2
} from 'lucide-react'
import { Html5QrcodeScanner } from 'html5-qrcode'
import api from '../api/axios'

const PAGE_SIZE = 30

// ─── QR Scanner Modal ────────────────────────────────────────────────────────────
function QRScanModal({ onScanned, onClose }) {
  const scannerRef = useRef(null)
  const divId = 'amort-qr-scanner'

  useEffect(() => {
    const scanner = new Html5QrcodeScanner(divId, {
      fps: 10,
      qrbox: { width: 260, height: 260 },
      aspectRatio: 1,
      showTorchButtonIfSupported: true,
    }, false)
    scanner.render(
      (text) => { scanner.clear(); onScanned(text) },
      (err) => {}
    )
    scannerRef.current = scanner
    return () => { try { scanner.clear() } catch(e) {} }
  }, [])

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/90 backdrop-blur-sm">
      <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
        <h2 className="text-white font-black text-lg flex items-center gap-2">
          <QrCode size={22} className="text-[#e3000f]"/> Scanner QR
        </h2>
        <button onClick={onClose} className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-white">
          <X size={18}/>
        </button>
      </div>
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-6">
        <div id={divId} className="w-full max-w-sm rounded-2xl overflow-hidden"/>
        <p className="text-white/60 text-sm font-medium mt-4 text-center">
          Pointez la caméra vers le QR code de l'article
        </p>
      </div>
    </div>
  )
}

// ─── Location Popup (after scan) ─────────────────────────────────────────────────
function LocationPopup({ item, bureaux, onClose, onSaved }) {
  const [location, setLocation] = useState(item?.location || '')
  const [saving, setSaving] = useState(false)
  const [showBureaux, setShowBureaux] = useState(false)

  const handleSave = async () => {
    if (!location.trim()) return
    setSaving(true)
    try {
      const r = await api.post(`/amortissable-items/${item.id}/scan/`, { location: location.trim() })
      await api.post('/users/log_action/', { action: 'SCAN', details: { nomenclature: item.nomenclature } })
      onSaved(r.data)
      onClose()
    } catch(e) { console.error(e) }
    finally { setSaving(false) }
  }

  if (!item) return null

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/50 backdrop-blur-sm">
      <div className="bg-white w-full rounded-t-3xl shadow-2xl" onClick={e => e.stopPropagation()}>
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 bg-gray-200 rounded-full"/>
        </div>

        <div className="px-5 pb-8 pt-2 space-y-4">
          {/* Article info */}
          <div className="bg-gray-50 rounded-2xl p-4">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Article scanné</p>
            <p className="text-[13px] font-black text-[#e3000f] font-mono">{item.nomenclature}</p>
            <p className="text-sm font-semibold text-gray-900 mt-0.5 leading-tight">{item.designation}</p>
            {item.location && (
              <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                <MapPin size={10}/> Actuel : {item.location}
              </p>
            )}
          </div>

          {/* Location input */}
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">
              Assigner un emplacement *
            </label>
            <input
              autoFocus type="text" value={location}
              onChange={e => setLocation(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSave()}
              placeholder="Entrez l'emplacement..."
              className="w-full px-4 py-3.5 border-2 border-gray-200 rounded-2xl text-sm font-bold focus:outline-none focus:border-[#e3000f] transition-all"
            />
          </div>

          {/* Bureaux quick select */}
          {bureaux.length > 0 && (
            <div>
              <button onClick={() => setShowBureaux(!showBureaux)}
                className="text-xs font-bold text-[#e3000f] flex items-center gap-1">
                <Building2 size={12}/> Sélectionner depuis les bureaux
              </button>
              {showBureaux && (
                <div className="mt-2 grid grid-cols-2 gap-2 max-h-40 overflow-y-auto">
                  {bureaux.map(b => (
                    <button key={b.id} onClick={() => { setLocation(b.designation); setShowBureaux(false) }}
                      className={`text-left px-3 py-2 rounded-xl text-xs font-bold border-2 transition-colors ${location === b.designation ? 'border-[#e3000f] bg-red-50 text-[#e3000f]' : 'border-gray-100 bg-gray-50 text-gray-700'}`}>
                      {b.designation}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Buttons */}
          <div className="flex gap-3 pt-1">
            <button onClick={onClose}
              className="flex-1 py-3.5 bg-gray-100 text-gray-700 font-black rounded-2xl">
              Annuler
            </button>
            <button onClick={handleSave} disabled={saving || !location.trim()}
              className="flex-1 py-3.5 bg-[#e3000f] text-white font-black rounded-2xl flex items-center justify-center gap-2 disabled:opacity-50">
              {saving ? <Loader2 size={18} className="animate-spin"/> : <CheckCircle size={18}/>}
              Valider
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Not Found Popup ─────────────────────────────────────────────────────────────
function NotFoundPopup({ code, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-4">
      <div className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-2xl text-center">
        <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4">
          <X size={28} className="text-[#e3000f]"/>
        </div>
        <h2 className="font-black text-gray-900 text-lg mb-1">Article non trouvé</h2>
        <p className="text-sm text-gray-500 font-medium mb-1">Code scanné :</p>
        <p className="text-xs font-mono text-gray-700 bg-gray-100 rounded-xl px-3 py-2 mb-4">{code}</p>
        <button onClick={onClose} className="w-full py-3.5 bg-[#e3000f] text-white font-black rounded-2xl">
          Réessayer
        </button>
      </div>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────────
export function TeamAmortissableWorkPage({ onScanSuccess }) {
  const [items, setItems]       = useState([])
  const [loading, setLoading]   = useState(false)
  const [search, setSearch]     = useState('')
  const [page, setPage]         = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [bureaux, setBureaux]   = useState([])

  // Modal states
  const [showScanner, setShowScanner]     = useState(false)
  const [foundItem, setFoundItem]         = useState(null)
  const [notFoundCode, setNotFoundCode]   = useState(null)
  const [scanLoading, setScanLoading]     = useState(false)

  const loadItems = useCallback(async (pg = 1) => {
    setLoading(true)
    try {
      const params = { page: pg, page_size: PAGE_SIZE }
      if (search.trim()) params.search = search.trim()
      const r = await api.get('/amortissable-items/', { params })
      const d = r.data
      setItems(d.results ?? d)
      setTotalCount(d.count ?? d.length)
    } catch(e) { console.error(e) }
    finally { setLoading(false) }
  }, [search])

  const loadBureaux = useCallback(async () => {
    try { const r = await api.get('/bureaux/'); setBureaux(r.data.results ?? r.data) }
    catch(e) {}
  }, [])

  useEffect(() => { loadBureaux() }, [loadBureaux])
  useEffect(() => { setPage(1); loadItems(1) }, [])
  useEffect(() => {
    const t = setTimeout(() => { setPage(1); loadItems(1) }, 400)
    return () => clearTimeout(t)
  }, [search])

  const handleScanned = async (code) => {
    setShowScanner(false)
    setScanLoading(true)
    try {
      // Try to find item by nomenclature
      const r = await api.get('/amortissable-items/', { params: { search: code, page_size: 5 } })
      const items_found = r.data.results ?? r.data
      // Find exact match
      const exact = items_found.find(it => it.nomenclature === code || it.nomenclature.includes(code))
      if (exact) {
        setFoundItem(exact)
      } else {
        setNotFoundCode(code)
      }
    } catch(e) { setNotFoundCode(code) }
    finally { setScanLoading(false) }
  }

  const handleSaved = (updated) => {
    setItems(prev => prev.map(it => it.id === updated.id ? updated : it))
    onScanSuccess && onScanSuccess()
  }

  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  return (
    <div className="flex flex-col h-full relative">

      {/* Search */}
      <div className="px-4 pt-2 pb-3 bg-white border-b border-gray-100">
        <div className="relative">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"/>
          <input type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Rechercher nomenclature, désignation..."
            className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-2xl text-sm font-medium focus:outline-none focus:border-[#e3000f] transition-all"/>
          {search && <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2"><X size={14} className="text-gray-400"/></button>}
        </div>
      </div>

      {/* Count */}
      <div className="px-4 py-2 flex items-center justify-between">
        <p className="text-xs text-gray-400 font-bold">{totalCount.toLocaleString('fr-DZ')} articles</p>
        {totalPages > 1 && (
          <div className="flex items-center gap-2">
            <button disabled={page<=1} onClick={() => { const p=page-1; setPage(p); loadItems(p) }}
              className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center disabled:opacity-40">
              <ChevronLeft size={14}/>
            </button>
            <span className="text-xs font-bold text-gray-500">{page}/{totalPages}</span>
            <button disabled={page>=totalPages} onClick={() => { const p=page+1; setPage(p); loadItems(p) }}
              className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center disabled:opacity-40">
              <ChevronRight size={14}/>
            </button>
          </div>
        )}
      </div>

      {/* Items list */}
      <div className="flex-1 overflow-y-auto px-4 pb-24 space-y-2">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 size={28} className="animate-spin text-[#e3000f]"/>
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-16 text-gray-400 font-medium text-sm">Aucun article trouvé</div>
        ) : items.map(item => (
          <div key={item.id}
            className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex items-start gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-xs font-black text-[#e3000f] font-mono leading-tight">{item.nomenclature}</p>
              <p className="text-sm font-semibold text-gray-900 mt-0.5 leading-tight truncate">{item.designation}</p>
              <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                <span className="text-[10px] font-bold px-2 py-0.5 bg-blue-50 text-blue-700 rounded-full">{item.unite}</span>
                {item.is_located
                  ? <span className="text-[10px] font-bold px-2 py-0.5 bg-green-100 text-green-700 rounded-full flex items-center gap-1">
                      <CheckCircle size={9}/> {item.location}
                    </span>
                  : <span className="text-[10px] font-bold px-2 py-0.5 bg-amber-100 text-amber-700 rounded-full flex items-center gap-1">
                      <Clock size={9}/> Non localisé
                    </span>}
              </div>
              {item.scanned_at && (
                <p className="text-[10px] text-gray-400 mt-1">
                  Scanné : {new Date(item.scanned_at).toLocaleDateString('fr-DZ')} {new Date(item.scanned_at).toLocaleTimeString('fr-DZ', {hour:'2-digit',minute:'2-digit'})}
                  {item.scanned_by_name && ` · ${item.scanned_by_name}`}
                </p>
              )}
            </div>
            <button onClick={() => setFoundItem(item)}
              className="shrink-0 w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center text-gray-400 hover:bg-red-50 hover:text-[#e3000f] transition-colors">
              <MapPin size={15}/>
            </button>
          </div>
        ))}
      </div>

      {/* FAB — scan button */}
      <div className="fixed bottom-24 right-5 z-30">
        {scanLoading ? (
          <div className="w-16 h-16 rounded-full bg-[#e3000f] shadow-2xl flex items-center justify-center">
            <Loader2 size={28} className="text-white animate-spin"/>
          </div>
        ) : (
          <button onClick={() => setShowScanner(true)}
            className="w-16 h-16 rounded-full bg-[#e3000f] shadow-2xl text-white flex items-center justify-center hover:bg-[#c0000d] active:scale-95 transition-all">
            <QrCode size={28}/>
          </button>
        )}
      </div>

      {/* Modals */}
      {showScanner && <QRScanModal onScanned={handleScanned} onClose={() => setShowScanner(false)}/>}
      {foundItem && <LocationPopup item={foundItem} bureaux={bureaux} onClose={() => setFoundItem(null)} onSaved={handleSaved}/>}
      {notFoundCode && <NotFoundPopup code={notFoundCode} onClose={() => setNotFoundCode(null)}/>}
    </div>
  )
}
