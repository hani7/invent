import { useEffect, useState, useCallback, useRef, useMemo } from 'react'
import { iOSCard } from '../components/iOSCard'
import { iOSModalSheet } from '../components/iOSModalSheet'
import api from '../api/axios'
import localforage from 'localforage'
import JsBarcode from 'jsbarcode'
import {
  Search, Filter, ChevronRight, ChevronLeft, X, Save, Trash2,
  Package, MapPin, FileSpreadsheet, Edit2, Printer
} from 'lucide-react'

const CONDITION_BADGE = {
  NEW: 'badge-green', INSPECTED: 'badge-blue', REPAIRED: 'badge-orange',
  OVERHAUL: 'badge-purple', SV: 'badge-blue', US: 'badge-red', SCRAP: 'badge-gray',
}

const CONDITION_FR = {
  NEW: 'NEUF', INSPECTED: 'INSPECTÉ', REPAIRED: 'RÉPARÉ',
  OVERHAUL: 'RÉVISÉ', SV: 'SV', US: 'US', SCRAP: 'REBUT',
}

// ── Local barcode component (uses JsBarcode, no external API) ──
function BarcodeBar({ value, height = 40 }) {
  const svgRef = useRef()
  useEffect(() => {
    if (!svgRef.current || !value) return
    try {
      JsBarcode(svgRef.current, value, {
        format: 'CODE128',
        lineColor: '#000',
        background: 'transparent',
        width: 1.8,
        height,
        displayValue: false,
        margin: 0,
      })
    } catch (e) {
      // silently ignore invalid characters
    }
  }, [value, height])
  return <svg ref={svgRef} style={{ display: 'block', maxWidth: '100%' }} />
}

function ItemRow({ item, index, onSelect }) {
  const condClass = CONDITION_BADGE[item.condition] ?? 'badge-gray'

  return (
    <tr onClick={() => onSelect(item)} className="hover:bg-red-50/30 border-b border-gray-100/60 transition-colors bg-white group cursor-pointer text-center">
      <td className="px-5 py-3.5 text-[12px] font-bold text-gray-400 border-r border-gray-50 bg-gray-50/30 text-center">{index}</td>
      <td className="px-5 py-3.5 text-[12px] font-bold text-gray-900 border-r border-gray-50 text-left max-w-[200px] truncate" title={item.part_number}>{item.part_number}</td>
      <td className="px-5 py-3.5 text-[12px] font-medium text-gray-700 text-left max-w-[200px] truncate" title={item.description}>{item.description}</td>
      <td className="px-5 py-3.5 text-[12px] font-medium text-gray-700 text-left">{item.quantity}</td>
      <td className="px-5 py-3.5 text-[12px] font-medium text-gray-700 text-left">{item.unit_price}</td>
      <td className="px-5 py-3.5 text-[12px] font-medium text-gray-700 text-left font-bold">{item.total_amount}</td>
      <td className="px-6 py-3.5 text-[12px] font-medium text-gray-400 border-l border-dashed border-gray-200 bg-blue-50/10 text-center font-bold text-blue-600">{item.c1 || '—'}</td>
      <td className="px-6 py-3.5 text-[12px] font-medium text-gray-400 border-l border-dashed border-gray-200 bg-purple-50/10 text-center font-bold text-purple-600">{item.c2 || '—'}</td>
      <td className="px-6 py-3.5 text-[12px] font-medium text-gray-400 border-l border-dashed border-gray-200 bg-green-50/10 text-center font-bold text-green-600">{item.c3 || '—'}</td>
      <td className="px-6 py-3.5 text-[12px] font-medium text-gray-700 border-l border-dashed border-gray-200">{item.location || '—'}</td>
      <td className="px-6 py-3.5 text-[12px] font-medium text-gray-700 border-l border-dashed border-gray-200">{item.measure_unit || '—'}</td>
      {/* Last Scan Date */}
      <td className="px-6 py-3.5 text-[12px] font-medium text-gray-700 border-l border-dashed border-gray-200 whitespace-nowrap">
        {item.last_scan_date || '—'}
      </td>
      {/* Last Scan Time */}
      <td className="px-6 py-3.5 text-[12px] font-medium text-gray-700 border-l border-dashed border-gray-200 whitespace-nowrap">
        {item.last_scan_time || '—'}
      </td>
      {/* Scanne par */}
      <td className="px-6 py-3.5 text-[12px] border-l border-dashed border-gray-200 whitespace-nowrap">
        {item.scanned_by
          ? <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-50 text-blue-700 rounded-full font-semibold text-[11px]">{item.scanned_by}</span>
          : <span className="text-gray-400">—</span>}
      </td>
      {/* Imprime par */}
      <td className="px-6 py-3.5 text-[12px] border-l border-dashed border-gray-200 whitespace-nowrap">
        {item.printed_by
          ? <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-purple-50 text-purple-700 rounded-full font-semibold text-[11px]">{item.printed_by}</span>
          : <span className="text-gray-400">—</span>}
      </td>
      <td className="px-6 py-3.5 text-right">
        {item.condition ? (
          <span className={`badge ${condClass}`}>{CONDITION_FR[item.condition] || item.condition}</span>
        ) : (
          <span className="text-gray-400 font-bold">—</span>
        )}
      </td>
      <td className="px-6 py-3.5 text-center">
        <div className="flex items-center justify-center gap-3">
          <button onClick={(e) => { e.stopPropagation(); window.printTicket?.(item) }} className="text-gray-400 hover:text-black transition-colors" title="Imprimer">
            <Printer size={16} />
          </button>
          <button onClick={(e) => { e.stopPropagation(); onSelect(item) }} className="text-blue-500 hover:text-blue-700 transition-colors" title="Modifier">
            <Edit2 size={16} />
          </button>
        </div>
      </td>
    </tr>
  )
}

function SearchableSelect({ value, options, onChange, placeholder }) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const ref = useRef()

  useEffect(() => {
    const handleClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const filtered = options.filter(o => o.label.toLowerCase().includes(search.toLowerCase()))
  const selectedOpt = options.find(o => o.value === value)

  return (
    <div ref={ref} className="relative w-full">
      <div 
        onClick={() => { setOpen(!open); setSearch('') }} 
        className="ios-input cursor-pointer flex items-center justify-between bg-white"
      >
        <span className={selectedOpt ? 'text-black font-medium' : 'text-gray-400'}>{selectedOpt ? selectedOpt.label : placeholder}</span>
        <ChevronRight size={16} className={`transition-transform text-gray-400 ${open ? 'rotate-90' : 'rotate-0'}`} />
      </div>
      {open && (
        <div className="absolute z-[1000] top-full mt-1 left-0 w-full bg-white border border-gray-200 rounded-xl shadow-xl overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
          <div className="p-2 border-b border-gray-100">
            <input 
              autoFocus
              className="w-full bg-gray-50 px-3 py-2 rounded-lg text-sm outline-none border border-gray-100 focus:border-red-500/50 focus:ring-2 focus:ring-red-500/20 transition-all" 
              placeholder="Rechercher..." 
              value={search} 
              onChange={e => setSearch(e.target.value)} 
            />
          </div>
          <div className="overflow-y-auto max-h-48 flex-1">
            {filtered.length === 0 ? (
              <div className="p-3 text-sm text-gray-500 text-center">Aucun résultat</div>
            ) : (
              filtered.map(o => (
                <div 
                  key={o.value} 
                  onClick={() => { onChange(o.value); setOpen(false); }}
                  className={`px-4 py-2.5 text-sm cursor-pointer hover:bg-red-50/50 transition-colors ${value === o.value ? 'bg-red-50 text-red-600 font-bold' : 'text-gray-700'}`}
                >
                  {o.label}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}

const Field = ({ label, k, type = 'text', opts, readOnly = false, searchable = false, form, set }) => (
  <div>
    <label className="block text-xs font-semibold text-ios-gray mb-1 uppercase tracking-wide">{label}</label>
    {opts && !readOnly
      ? (searchable 
          ? <SearchableSelect value={form[k]} options={opts} onChange={v => set(k, v)} placeholder={`Sélectionner...`} />
          : <select className="ios-input ios-select" value={form[k]} onChange={e => set(k, e.target.value)}>
              {opts.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
        )
      : <input className={`ios-input ${readOnly ? 'bg-gray-100 text-gray-500 font-bold cursor-not-allowed' : ''}`} type={type} value={form[k] ?? ''} onChange={e => !readOnly && set(k, e.target.value)} readOnly={readOnly} />
    }
  </div>
)

function ItemForm({ item, choices, onSave, onDelete, onClose }) {
  const blank = {
    part_number: '', serial_number: '', batch_number: '', description: '',
    store: 'BO1', location: '', location_desc: '', measure_unit: 'EA',
    quantity: '0', unit_price: '0', condition: 'NEW', repairable: false, notes: '',
    c1: '', c2: '', c3: ''
  }
  const [form, setForm]     = useState(item ?? blank)
  const [saving, setSaving] = useState(false)

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSave = async () => {
    setSaving(true)
    try {
      if (item?.id && String(item.id).startsWith('excel-')) {
        // Save locally to localforage
        const parts = String(item.id).split('-');
        const tab = parts[1];
        const index = parseInt(parts[2], 10);
        
        const cachedParsedSheets = await localforage.getItem('excel_parsed_sheets');
        if (cachedParsedSheets && cachedParsedSheets[tab] && cachedParsedSheets[tab][index]) {
           const row = cachedParsedSheets[tab][index];
           row['_c1'] = form.c1;
           row['_c2'] = form.c2;
           row['_c3'] = form.c3;
           row['_location'] = form.location;
           row['_measure_unit'] = form.measure_unit;
           row['_condition'] = form.condition;
           
           cachedParsedSheets[tab][index] = row;
           await localforage.setItem('excel_parsed_sheets', cachedParsedSheets);
        }
      } else if (item?.id && String(item.id).startsWith('mock-')) {
        console.log("Mock saved", form);
      } else {
        if (item?.id) await api.patch(`/inventory/${item.id}/`, form)
        else           await api.post('/inventory/', form)
      }
      onSave()
      onClose()
    } catch (e) {
      alert('Save failed: ' + (e.response?.data ? JSON.stringify(e.response.data) : e.message))
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!window.confirm('Delete this item?')) return
    // Local-only items cannot be deleted via the API
    if (!item?.id || String(item.id).startsWith('excel-') || String(item.id).startsWith('mock-')) {
      onSave(); onClose()
      return
    }
    await api.delete(`/inventory/${item.id}/`)
    onSave(); onClose()
  }

  return (
    <div className="space-y-4 pb-48">
      {/* READ ONLY INFO */}
      <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100 space-y-3">
        <h3 className="text-xs font-bold text-[#cc0000] uppercase tracking-wider mb-3 flex items-center gap-2">
          Informations Article
        </h3>
        <Field label="Part Number"    k="part_number" readOnly={true} form={form} set={set} />
        <Field label="Désignation"    k="description" readOnly={true} form={form} set={set} />
        <Field label="Serial Number"  k="serial_number" readOnly={true} form={form} set={set} />
      </div>

      {/* EDITABLE FIELDS */}
      <div className="p-4 bg-white rounded-2xl border border-gray-200 shadow-sm space-y-3 relative z-10">
        <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wider mb-3 flex items-center gap-2">
          Inventaire Physique
        </h3>
        <div className="grid grid-cols-3 gap-3 relative z-50">
          <Field label="Comptage 1" k="c1" form={form} set={set} />
          <Field label="Comptage 2" k="c2" form={form} set={set} />
          <Field label="Comptage 3" k="c3" form={form} set={set} />
        </div>
        <div className="grid grid-cols-2 gap-3 mt-2 relative z-40">
          <Field label="Location" k="location" form={form} set={set} />
          <Field label="Unité de Mesure" k="measure_unit" opts={choices?.units} searchable={true} form={form} set={set} />
        </div>
        <div className="mt-2 relative z-30">
          <Field label="État (Condition)" k="condition" opts={choices?.conditions?.map(c => ({ value: c.value, label: CONDITION_FR[c.value] || c.label }))} searchable={true} form={form} set={set} />
        </div>
      </div>

      <div className="flex gap-3 pt-4">
        <button onClick={handleSave} disabled={saving} className="ios-btn ios-btn-primary w-full">
          {saving ? 'Enregistrement…' : <><Save size={15} /> Enregistrer</>}
        </button>
      </div>
    </div>
  )
}

export function InventoryPage({ scannedCode, onScanConsumed, activeTab = 'BO1', setActiveTab, refreshTrigger }) {
  const [items, setItems]       = useState([])
  const [total, setTotal]       = useState(0)
  const [page, setPage]         = useState(1)
  const [loading, setLoading]   = useState(false)
  const [search, setSearch]     = useState('')
  const [filters, setFilters]   = useState({ store: '', condition: '', repairable: '', date_from: '', date_to: '' })
  const [choices, setChoices]   = useState(null)
  const [selected, setSelected] = useState(null)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [isNew, setIsNew]       = useState(false)
  const [ticketToPrint, setTicketToPrint] = useState(null)

  // Attach print function to window for ItemForm
  useEffect(() => {
    window.printTicket = (item) => {
      // All authenticated users get full web access
      setTicketToPrint(item)
    }
    return () => { delete window.printTicket }
  }, [])

  // Close overlays with ESC
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        if (ticketToPrint) setTicketToPrint(null)
        if (sheetOpen) setSheetOpen(false)
      }
    }
    window.addEventListener('keydown', handleEsc)
    return () => window.removeEventListener('keydown', handleEsc)
  }, [ticketToPrint, sheetOpen])

  const load = useCallback(async (pg = 1, q = search, f = filters, tab = activeTab) => {
    setLoading(true)
    await new Promise(resolve => setTimeout(resolve, 50))

    try {
      let storeFilter = tab === 'TOUS' ? '' : tab
      const res = await api.get(`/inventory/?page=${pg}&page_size=20&search=${encodeURIComponent(q)}&store=${encodeURIComponent(storeFilter)}`)
      
      const results = res.data.results || []
      
      const mappedItems = results.map(apiItem => ({
        ...apiItem,
        c1: apiItem.scan_count >= 1 ? (apiItem.c1_quantity !== null ? `${apiItem.c1_quantity} ✓` : '✓') : '',
        c2: apiItem.scan_count >= 2 ? (apiItem.c2_quantity !== null ? `${apiItem.c2_quantity} ✓` : '✓') : '',
        c3: apiItem.scan_count >= 3 ? (apiItem.c3_quantity !== null ? `${apiItem.c3_quantity} ✓` : '✓') : '',
        last_scan_date: apiItem.last_counted_at ? new Date(apiItem.last_counted_at).toLocaleDateString() : '',
        last_scan_time: apiItem.last_counted_at ? new Date(apiItem.last_counted_at).toLocaleTimeString() : '',
        scanned_by: apiItem.last_counted_by_name || '',
        printed_by: apiItem.updated_by_name || '',
      }))

      setItems(pg === 1 ? mappedItems : prev => [...prev, ...mappedItems])
      setTotal(res.data.count || 0)
      setPage(pg)
    } catch (e) {
      console.error("Failed to load inventory", e)
      if (pg === 1) setItems([])
    } finally {
      setLoading(false)
    }
  }, [search, filters, activeTab])

  // ── Scroll sync: top mirror bar ↔ table ──────────────────────────────────
  const tableRef  = useRef(null)
  const mirrorRef = useRef(null)
  const syncing   = useRef(false)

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
    if (el) el.scrollLeft += dir * 500
  }

  // Update mirror spacer width when items change
  const [tableScrollWidth, setTableScrollWidth] = useState(0)
  useEffect(() => {
    if (tableRef.current) {
      setTableScrollWidth(tableRef.current.scrollWidth)
    }
  }, [items])

  useEffect(() => { load(1) }, [load, refreshTrigger])

  useEffect(() => {
    api.get('/inventory/choices/').then(r => setChoices(r.data)).catch(() => setChoices({ stores: [], conditions: [], units: [] }))
  }, [])

  // Consume scanned barcode → pre-fill search
  useEffect(() => {
    if (scannedCode) {
      setSearch(scannedCode)
      onScanConsumed?.()
    }
  }, [scannedCode, onScanConsumed])

  const openItem = (item) => { setSelected(item); setIsNew(false); setSheetOpen(true) }
  const newItem  = ()     => { setSelected(null);  setIsNew(true);  setSheetOpen(true) }

  const exportToExcel = async () => {
    if (items.length === 0) return
    try {
      const XLSX = await import('xlsx')
      
      const dataRows = items.map(item => {
        const rowData = {}
        
        rowData['Part Number'] = item.part_number || ''
        rowData['Description'] = item.description || ''
        rowData['Store'] = item.store || ''
        rowData['Location'] = item.location || ''
        rowData['QTY'] = item.quantity || 0
        rowData['Price (DZD)'] = item.unit_price || 0
        rowData['Amount (DZD)'] = item.total_amount || 0
        
        rowData['Comptage 1'] = item.c1 || ''
        rowData['Comptage 2'] = item.c2 || ''
        rowData['Comptage 3'] = item.c3 || ''
        rowData['U.M.'] = item.measure_unit || ''
        rowData['État'] = CONDITION_FR[item.condition] || item.condition || ''
        
        return rowData
      })
      
      const worksheet = XLSX.utils.json_to_sheet(dataRows)
      const workbook = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(workbook, worksheet, "Comptage")
      
      XLSX.writeFile(workbook, `Fiche_Comptage_${new Date().toISOString().slice(0,10)}.xlsx`, { compression: true })
    } catch (e) {
      console.error("Failed to export to XLSX", e)
      alert("Erreur lors de l'export Excel.")
    }
  }

  return (
    <div className="flex flex-col h-full print:p-0 print:m-0">
      {/* Main Content (Hidden during print) */}
      <div className="no-print h-full flex flex-col">
        {/* Header */}
        <div className="w-full px-[20px] pt-4 pb-1 space-y-3">
          <div className="flex items-center justify-between">
            <h1 className="text-[26px] font-bold text-gray-900">Magasins</h1>
            <button onClick={exportToExcel} className="ios-btn bg-green-600 hover:bg-green-700 text-white px-4 py-2 text-sm flex items-center gap-2 shadow-sm transition-colors">
              <FileSpreadsheet size={16} /> Exporter en Excel
            </button>
          </div>
        {/* Controls Row */}
        <div className="flex flex-col lg:flex-row gap-4 mb-4">
          {/* Segmented Control for Stores */}
          <div className="flex bg-gray-100 p-1.5 rounded-[18px] self-start shadow-inner">
            {['BO1', 'CO1', 'EO1', 'TO1'].map(tab => (
              <button
                key={tab}
                onClick={() => {
                  if (setActiveTab) setActiveTab(tab)
                  setPage(1)
                }}
                className={`px-5 py-2 text-sm font-bold rounded-[14px] transition-all duration-300 ${
                  activeTab === tab
                    ? 'bg-white text-[#cc0000] shadow-[0_2px_10px_rgba(0,0,0,0.06)] transform scale-100'
                    : 'text-gray-500 hover:text-gray-700 hover:bg-gray-200/50 scale-95'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative flex-1 group">
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#cc0000] transition-colors" />
            <input
              className="w-full pl-10 pr-10 py-3 bg-gray-50/50 border border-gray-200 rounded-[18px] text-[14px] font-medium focus:outline-none focus:ring-4 focus:ring-[#cc0000]/10 focus:border-[#cc0000] transition-all text-gray-900 placeholder-gray-400"
              placeholder={`Rechercher dans le magasin "${activeTab}"…`}
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            {search && (
              <button onClick={() => setSearch('')}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                <X size={16} />
              </button>
            )}
          </div>
        </div>

        {/* Filters row */}
        <div className="grid grid-cols-4 gap-3 items-center pb-2">
          {choices && [
            { key: 'store',     opts: [{ value: '', label: 'Tous les magasins' }, ...choices.stores] },
            { key: 'condition', opts: [{ value: '', label: 'Toutes les conditions' }, ...(choices.conditions || []).map(c => ({ value: c.value, label: CONDITION_FR[c.value] || c.label }))] },
            { key: 'repairable', opts: [{ value: '', label: 'Réparable ?' }, { value: 'true', label: 'Oui' }, { value: 'false', label: 'Non' }] },
          ].map(({ key, opts }) => (
            <select
              key={key}
              className="ios-input ios-select text-sm py-0 px-4 w-full !rounded-[50px] h-[42px] shadow-sm flex items-center"
              value={filters[key]}
              onChange={e => {
                const nf = { ...filters, [key]: e.target.value }
                setFilters(nf)
              }}
            >
              {opts.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          ))}
          
          {/* Date Filters */}
          <div className="flex items-center gap-1 bg-white border border-[#E5E5EA] rounded-[50px] h-[42px] px-4 w-full justify-between shadow-sm">
            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">De</span>
            <input 
              type="date" 
              className="text-[11px] bg-transparent border-none outline-none text-gray-700 font-medium p-0"
              value={filters.date_from}
              onChange={e => {
                const nf = { ...filters, date_from: e.target.value }
                setFilters(nf)
              }}
            />
            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider pl-1 border-l border-gray-100">À</span>
            <input 
              type="date" 
              className="text-[11px] bg-transparent border-none outline-none text-gray-700 font-medium p-0"
              value={filters.date_to}
              onChange={e => {
                const nf = { ...filters, date_to: e.target.value }
                setFilters(nf)
              }}
            />
          </div>
        </div>

        <p className="text-xs text-ios-gray">{total.toLocaleString()} items</p>
      </div>

      {/* List as Table */}
      <div className="flex-1 overflow-y-auto">
        <div className="mx-[20px]">

          {/* ── Top scrollbar strip with red arrows ── */}
          {items.length > 0 && (
            <div className="flex items-center gap-2 mb-1 sticky top-0 z-20 bg-white py-1 px-3">
              {/* Left arrow */}
              <button
                onClick={() => scroll(-1)}
                className="shrink-0 w-7 h-7 rounded-full bg-[#cc0000] hover:bg-[#aa0000] active:scale-90 text-white flex items-center justify-center shadow transition-all"
              >
                <ChevronLeft size={16} strokeWidth={2.5} />
              </button>

              {/* Mirror scrollbar */}
              <div
                ref={mirrorRef}
                onScroll={onMirrorScroll}
                className="flex-1 overflow-x-auto [&::-webkit-scrollbar]:h-[6px] [&::-webkit-scrollbar-track]:bg-gray-100 [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#cc0000] [&::-webkit-scrollbar-thumb]:rounded-full"
              >
                <div style={{ width: tableScrollWidth, height: 1 }} />
              </div>

              {/* Right arrow */}
              <button
                onClick={() => scroll(1)}
                className="shrink-0 w-7 h-7 rounded-full bg-[#cc0000] hover:bg-[#aa0000] active:scale-90 text-white flex items-center justify-center shadow transition-all"
              >
                <ChevronRight size={16} strokeWidth={2.5} />
              </button>
            </div>
          )}

          {/* ── Table card ── */}
          <div className="bg-white border border-gray-100 shadow-[0_8px_40px_rgb(0,0,0,0.04)] rounded-[24px] overflow-hidden">
          {items.length === 0 && !loading && (
            <div className="flex flex-col items-center py-12 gap-2 text-ios-gray">
              <Package size={40} className="opacity-30" />
              <p className="text-sm">Aucun article trouvé</p>
            </div>
          )}
          {items.length > 0 && (
            <div
              ref={tableRef}
              onScroll={onTableScroll}
              className="overflow-x-auto [&::-webkit-scrollbar]:hidden"
            >
              <table className="w-full text-left border-collapse whitespace-nowrap">
                <thead>
                  <tr className="bg-gray-50/80 border-b border-gray-200 text-center">
                    <th className="px-5 py-4 w-12 text-center text-[11px] font-bold text-gray-400 uppercase tracking-widest bg-gray-50/50">N°</th>
                    <th className="px-5 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-widest text-left">PART NUMBER</th>
                    <th className="px-5 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-widest text-left">DESCRIPTION</th>
                    <th className="px-5 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-widest text-left">QTY</th>
                    <th className="px-5 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-widest text-left">PRICE (DZD)</th>
                    <th className="px-5 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-widest text-left">AMOUNT (DZD)</th>
                    <th className="px-6 py-4 text-[11px] font-bold text-blue-500 uppercase tracking-widest border-l border-gray-200 bg-blue-50/30">Comptage 1</th>
                    <th className="px-6 py-4 text-[11px] font-bold text-purple-500 uppercase tracking-widest border-l border-gray-200 bg-purple-50/30">Comptage 2</th>
                    <th className="px-6 py-4 text-[11px] font-bold text-green-500 uppercase tracking-widest border-l border-gray-200 bg-green-50/30">Comptage 3</th>
                    <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-widest border-l border-gray-200">Location</th>
                    <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-widest bg-gray-50/50">U.M.</th>
                    <th className="px-6 py-4 text-[11px] font-bold text-orange-500 uppercase tracking-widest border-l border-gray-200 bg-orange-50/20 whitespace-nowrap">Dern. Scan Date</th>
                    <th className="px-6 py-4 text-[11px] font-bold text-orange-500 uppercase tracking-widest border-l border-gray-200 bg-orange-50/20 whitespace-nowrap">Dern. Scan Heure</th>
                    <th className="px-6 py-4 text-[11px] font-bold text-blue-600 uppercase tracking-widest border-l border-gray-200 bg-blue-50/20 whitespace-nowrap">Scanné par</th>
                    <th className="px-6 py-4 text-[11px] font-bold text-purple-600 uppercase tracking-widest border-l border-gray-200 bg-purple-50/20 whitespace-nowrap">Imprimé par</th>
                    <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-widest text-right">État</th>
                    <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-widest text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100/60">
                  {items.map((item, i) => <ItemRow key={item.id} item={item} index={(page - 1) * 20 + i + 1} onSelect={openItem} />)}
                </tbody>
              </table>
            </div>
          )}
          </div>
        </div>

        {items.length < total && (
          <div className="px-4 py-4">
            <button
              onClick={() => load(page + 1)}
              disabled={loading}
              className="ios-btn ios-btn-secondary w-full"
            >
              {loading ? 'Chargement…' : `Charger plus (${total - items.length} restants)`}
            </button>
          </div>
        )}
      </div>

      {/* Centered Window Modal for Edit */}
      {sheetOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl w-[90%] max-w-xl flex flex-col shadow-2xl animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50 rounded-t-2xl">
              <h2 className="text-lg font-bold text-gray-900">
                {isNew ? 'New Stock Item' : `Modifier — ${selected?.part_number}`}
              </h2>
              <button onClick={() => setSheetOpen(false)} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-200 rounded-full transition-colors">
                <X size={20} />
              </button>
            </div>
            
            {/* Modal Body */}
            <div className="p-6 max-h-[80vh] overflow-y-auto">
              {choices && (
                <ItemForm
                  item={isNew ? null : selected}
                  choices={choices}
                  onSave={() => load(1)}
                  onClose={() => setSheetOpen(false)}
                />
              )}
            </div>
          </div>
        </div>
      )}
      </div> {/* End of no-print wrapper */}

      {/* ─── PRINT OVERLAY ─── */}
      {ticketToPrint && (
        <>
          <style>{`
            @media print {
              .no-print { display: none !important; }
              header, nav { display: none !important; }
              html, body, #root, .h-screen, main, .overflow-hidden, .overflow-y-auto, .fixed, .inset-0 {
                height: auto !important; min-height: 100vh !important; overflow: visible !important; position: static !important; transform: none !important; padding: 0 !important; margin: 0 !important; background: white !important;
              }
              .print-wrapper { position: static !important; background: white !important; display: flex !important; align-items: center !important; justify-content: center !important; }
              .print-inner { position: static !important; width: 102mm !important; max-width: 102mm !important; height: 65mm !important; min-height: 0 !important; box-shadow: none !important; padding: 0 !important; margin: 0 !important; overflow: visible !important; border: none !important; background: white !important; }
              @page { size: 102mm 65mm; margin: 0; }
            }
          `}</style>
          
          <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm print-wrapper">
            <div className="bg-white rounded-2xl w-[90%] max-w-2xl flex flex-col overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200 print-inner">
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50 no-print">
                <div className="flex items-center gap-3">
                  <Printer className="text-gray-800" size={24} />
                  <div>
                    <h2 className="text-lg font-bold text-gray-900">Impression du Ticket</h2>
                    <p className="text-xs text-gray-500">Format : Étiquette Magasin (102x65mm)</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => setTicketToPrint(null)} className="px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded-lg text-sm font-bold text-gray-700 transition-colors">
                    Annuler
                  </button>
                  <button onClick={() => window.print()} className="px-4 py-2 bg-gray-900 hover:bg-black rounded-lg text-sm font-bold text-white transition-colors flex items-center gap-2 shadow-md">
                    <Printer size={16} /> Lancer l'impression
                  </button>
                </div>
              </div>
              
              <div className="flex-1 overflow-y-auto bg-gray-50 p-8 flex justify-center print-inner">
                {/* ── TICKET LAYOUT — exact PDF structure ── */}
                <div
                  id="print-section"
                  className="print-inner"
                  style={{
                    background: 'white',
                    width: '102mm', height: '65mm',
                    border: '2px solid #000',
                    boxSizing: 'border-box',
                    fontFamily: 'Arial, Helvetica, sans-serif',
                    color: '#000',
                    fontWeight: 900,
                    display: 'flex',
                    flexDirection: 'column',
                    padding: '2mm 3mm 0 3mm',
                    gap: '0mm',
                    overflow: 'hidden',
                  }}
                >
                  {/* ── TOP ROW: barcodes left | logo right ── */}
                  <div style={{ flex: 1, minHeight: 0, display: 'flex', gap: '2mm' }}>

                    {/* LEFT: Two stacked barcodes — 60% width, no labels */}
                    <div style={{ flex: '0 0 60%', display: 'flex', flexDirection: 'column', gap: '1.5mm', justifyContent: 'center', paddingLeft: '35px' }}>
                      {/* Barcode 1 + value */}
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        <BarcodeBar value={ticketToPrint.part_number || 'N/A'} height={26} />
                        <span style={{ fontSize: '8.5pt', fontWeight: 800, letterSpacing: '0.5px', marginTop: '1px', textAlign: 'center', fontFamily: 'Poppins, sans-serif' }}>
                          {ticketToPrint.part_number || 'N/A'}
                        </span>
                      </div>
                      {/* Barcode 2 + value */}
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        <BarcodeBar value={ticketToPrint.serial_number || ticketToPrint.batch_number || 'N/A'} height={26} />
                        <span style={{ fontSize: '8.5pt', fontWeight: 800, letterSpacing: '0.5px', marginTop: '1px', textAlign: 'center', fontFamily: 'Poppins, sans-serif' }}>
                          {ticketToPrint.serial_number || ticketToPrint.batch_number || 'N/A'}
                        </span>
                      </div>
                    </div>

                    {/* RIGHT: logo only */}
                    <div style={{ flex: '0 0 40%', display: 'flex', alignItems: 'flex-start', justifyContent: 'flex-end', paddingTop: '1mm', paddingRight: '2mm' }}>
                      <img src="/air.png" alt="Air Algerie" style={{ height: '12mm', width: 'auto', objectFit: 'contain', filter: 'brightness(0)' }} />
                    </div>

                  </div>

                  {/* ── BOTTOM: Description box — full width, rounded thick border ── */}
                  <div style={{
                    border: '2px solid #000',
                    borderRadius: '5mm',
                    padding: '1.5mm 3mm',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    minHeight: '13mm',
                    marginLeft: '20px',
                  }}>
                    <div style={{ fontWeight: 900, fontSize: '12pt', lineHeight: 1.2, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>
                      {ticketToPrint.description || 'Description'}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 900, fontSize: '11pt' }}>
                      <span>{
                        ticketToPrint.owner ||
                        ticketToPrint.Owner ||
                        ticketToPrint.OWNER ||
                        (ticketToPrint.originalData && (
                          ticketToPrint.originalData.Owner ||
                          ticketToPrint.originalData.owner ||
                          ticketToPrint.originalData.OWNER
                        )) ||
                        ticketToPrint.station ||
                        ticketToPrint.store ||
                        '—'
                      }</span>
                      <span>Mag : {ticketToPrint.store || '—'}</span>
                      <span>Pos : {
                        ticketToPrint.location ||
                        ticketToPrint.LOCATION ||
                        ticketToPrint.Location ||
                        ticketToPrint.location_desc ||
                        (ticketToPrint.originalData && (
                          ticketToPrint.originalData.location ||
                          ticketToPrint.originalData.LOCATION ||
                          ticketToPrint.originalData.Location ||
                          ticketToPrint.originalData.location_desc
                        )) || '—'
                      }</span>
                    </div>
                  </div>
                  {/* 35px bottom spacer — reliable in print */}
                  <div style={{ height: '35px', flexShrink: 0 }} />

                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
