import { useEffect, useState, useCallback, useRef } from 'react'
import { iOSCard } from '../components/iOSCard'
import { iOSModalSheet } from '../components/iOSModalSheet'
import api from '../api/axios'
import localforage from 'localforage'
import {
  Search, Filter, ChevronRight, X, Save, Trash2,
  Package, MapPin, Hash, Weight, Printer, FileSpreadsheet, Edit2
} from 'lucide-react'

const CONDITION_BADGE = {
  NEW: 'badge-green', INSPECTED: 'badge-blue', REPAIRED: 'badge-orange',
  OVERHAUL: 'badge-purple', SV: 'badge-blue', US: 'badge-red', SCRAP: 'badge-gray',
}

const CONDITION_FR = {
  NEW: 'NEUF', INSPECTED: 'INSPECTÉ', REPAIRED: 'RÉPARÉ',
  OVERHAUL: 'RÉVISÉ', SV: 'SV', US: 'US', SCRAP: 'REBUT',
}

function ItemRow({ item, index, dynamicCols, onSelect }) {
  const condClass = CONDITION_BADGE[item.condition] ?? 'badge-gray'
  const isDynamic = item.originalData != null

  return (
    <tr onClick={() => onSelect(item)} className="hover:bg-red-50/30 border-b border-gray-100/60 transition-colors bg-white group cursor-pointer text-center">
      <td className="px-5 py-3.5 text-[12px] font-bold text-gray-400 border-r border-gray-50 bg-gray-50/30 text-center">{index}</td>
      {dynamicCols.map((col, i) => (
         <td key={i} className={`px-5 py-3.5 text-[12px] font-medium text-gray-700 ${i===0?'font-bold text-gray-900 border-r border-gray-50 text-left':''} max-w-[200px] truncate text-left`} title={isDynamic ? item.originalData[col] : item[col]}>
           {isDynamic ? item.originalData[col] : item[col]}
         </td>
      ))}
      <td className="px-6 py-3.5 text-[12px] font-medium text-gray-400 border-l border-dashed border-gray-200 bg-blue-50/10 text-center font-bold text-blue-600">{item.c1 || '—'}</td>
      <td className="px-6 py-3.5 text-[12px] font-medium text-gray-400 border-l border-dashed border-gray-200 bg-purple-50/10 text-center font-bold text-purple-600">{item.c2 || '—'}</td>
      <td className="px-6 py-3.5 text-[12px] font-medium text-gray-400 border-l border-dashed border-gray-200 bg-green-50/10 text-center font-bold text-green-600">{item.c3 || '—'}</td>
      <td className="px-6 py-3.5 text-[12px] font-medium text-gray-700 border-l border-dashed border-gray-200">{item.location || '—'}</td>
      <td className="px-6 py-3.5 text-[12px] font-medium text-gray-700 border-l border-dashed border-gray-200">{item.measure_unit || '—'}</td>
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

export function InventoryPage({ scannedCode, onScanConsumed, activeTab = 'BOI', setActiveTab }) {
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
    await new Promise(resolve => setTimeout(resolve, 50)) // Yield to browser to paint loading spinner

    try {
      let results = []
      let totalCount = 0
      
      try {
        const params = { page: pg, search: q, ...Object.fromEntries(Object.entries(f).filter(([,v]) => v)) }
        const res = await api.get('/inventory/', { params })
        results = res.data.results
        totalCount = res.data.count
      } catch (e) {
        console.log("Backend failed, falling back to local Excel data")
      }

      // Si le backend est vide, on charge les données du fichier Excel
      if (results.length === 0) {
        let allItems = []
        try {
          const cachedParsedSheets = await localforage.getItem('excel_parsed_sheets')
          
          if (cachedParsedSheets && cachedParsedSheets[tab]) {
            const cachedData = cachedParsedSheets[tab]
            
            if (cachedData && Array.isArray(cachedData) && cachedData.length > 0) {
              const rowKeys = Object.keys(cachedData[0])
              
              const findKey = (possibleKeys) => {
                for (let k of possibleKeys) {
                  const match = rowKeys.find(rk => rk.trim().toUpperCase() === k.toUpperCase())
                  if (match) return match
                }
                return null
              }

              const kPartNumber = findKey(['PART NUMBER', 'REFERENCE', 'PN'])
              const kSerial = findKey(['SERIAL NUMBER', 'SN', 'SERIAL-/BATCH NUMBER', 'SERIAL/BATCH NUMBER', 'BATCH NUMBER'])
              const kBatch = findKey(['BATCH NUMBER', 'BATCH'])
              const kDesc = findKey(['DESCRIPTION', 'DESIGNATION'])
              const kStore = findKey(['MAG', 'STORE'])
              const kLocation = findKey(['POS', 'LOCATION', 'POSITION'])
              const kMeasureUnit = findKey(['UM', 'UNIT', 'MEASURE UNIT', 'MEASURE_UNIT'])
              const kQuantity = findKey(['QTE', 'QUANTITY'])
              const kPrice = findKey(['PRIX', 'PRICE', 'UNIT PRICE'])
              const kCondition = findKey(['CONDITION', 'ETAT'])

              cachedData.forEach((row, index) => {
                allItems.push({
                  id: `excel-${tab}-${index}`,
                  part_number: (kPartNumber ? row[kPartNumber] : '') || `PN-${index}`,
                  serial_number: kSerial ? row[kSerial] : '',
                  batch_number: kBatch ? row[kBatch] : '',
                  description: (kDesc ? row[kDesc] : '') || `Article ${index}`,
                  store: (kStore ? row[kStore] : '') || tab,
                  location: row['_location'] || '', // Loaded from previous physical edit, or empty
                  measure_unit: row['_measure_unit'] || '', 
                  quantity: (kQuantity ? row[kQuantity] : '') || 1,
                  unit_price: (kPrice ? row[kPrice] : '') || (index % 2 === 0 ? 50000 : 80000),
                  condition: row['_condition'] || '', 
                  c1: row['_c1'] || '',
                  c2: row['_c2'] || '',
                  c3: row['_c3'] || '',

                  repairable: false,
                  originalData: row,
                })
              })
            }
          }
        } catch (e) {
          console.error("Localforage error", e)
        }

        // Fallback: Si aucun fichier Excel n'a été importé, on injecte de fausses données de test
        if (allItems.length === 0) {
          const mockItems = [
            // BO1 Items
            { id: 'mock-b1', part_number: 'ENG-7890-X', serial_number: 'SN-B991', description: 'Moteur Principal d\'avion', store: 'BO1', location: '', measure_unit: '', quantity: 1, unit_price: 1500000, condition: '', originalData: { 'Part Number': 'ENG-7890-X', 'Description': 'Moteur Principal d\'avion' } },
            { id: 'mock-b2', part_number: 'VALVE-45A', serial_number: 'SN-B992', description: 'Valve Hydraulique', store: 'BO1', location: '', measure_unit: '', quantity: 15, unit_price: 45000, condition: '', originalData: { 'Part Number': 'VALVE-45A', 'Description': 'Valve Hydraulique' } },
            // CO1 Items
            { id: 'mock-c1', part_number: 'PUMP-123', serial_number: 'SN-C01X', description: 'Pompe Hydraulique', store: 'CO1', location: '', measure_unit: '', quantity: 2, unit_price: 150000, condition: '', originalData: { 'Part Number': 'PUMP-123', 'Description': 'Pompe Hydraulique' } },
            { id: 'mock-c2', part_number: 'CABLE-ELEC-9', serial_number: '', description: 'Bobine Câble Électrique Haute Tension', store: 'CO1', location: '', measure_unit: '', quantity: 500, unit_price: 1200, condition: '', originalData: { 'Part Number': 'CABLE-ELEC-9', 'Description': 'Bobine Câble Électrique' } },
            // EO1 Items
            { id: 'mock-e1', part_number: 'SEAT-ECO-01', serial_number: 'SN-E88', description: 'Siège Passager Classe Éco', store: 'EO1', location: '', measure_unit: '', quantity: 45, unit_price: 125000, condition: '', originalData: { 'Part Number': 'SEAT-ECO-01', 'Description': 'Siège Passager Classe Éco' } },
            { id: 'mock-e2', part_number: 'LIGHT-LED-00', serial_number: '', description: 'Ampoule LED Cabine', store: 'EO1', location: '', measure_unit: '', quantity: 200, unit_price: 3500, condition: '', originalData: { 'Part Number': 'LIGHT-LED-00', 'Description': 'Ampoule LED Cabine' } },
            // TO1 Items
            { id: 'mock-t1', part_number: 'TOOL-CALIB-X', serial_number: 'SN-T11', description: 'Outil de Calibration Précision', store: 'TO1', location: '', measure_unit: '', quantity: 1, unit_price: 89000, condition: '', originalData: { 'Part Number': 'TOOL-CALIB-X', 'Description': 'Outil de Calibration' } },
            { id: 'mock-t2', part_number: 'WRENCH-SET-5', serial_number: '', description: 'Set de Clés Aéronautiques', store: 'TO1', location: '', measure_unit: '', quantity: 5, unit_price: 15000, condition: '', originalData: { 'Part Number': 'WRENCH-SET-5', 'Description': 'Set de Clés' } },
          ];
          // On simule le fonctionnement du fichier Excel en ne gardant que les items du magasin actif
          allItems = mockItems.filter(item => item.store === tab);
        }
        
        if (q) {
          const lowerQ = q.toLowerCase()
          allItems = allItems.filter(item => 
            String(item.part_number).toLowerCase().includes(lowerQ) || 
            String(item.description).toLowerCase().includes(lowerQ)
          )
        }
        
        results = allItems.slice((pg - 1) * 20, pg * 20)
        totalCount = allItems.length
      }

      setItems(pg === 1 ? results : prev => [...prev, ...results])
      setTotal(totalCount)
      setPage(pg)
    } finally {
      setLoading(false)
    }
  }, [search, filters, activeTab])

  useEffect(() => { load(1) }, [load])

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

  const dynamicCols = items.length > 0 && items[0].originalData 
    ? Object.keys(items[0].originalData) 
    : ['part_number', 'description', 'store', 'location']

  const exportToExcel = async () => {
    if (items.length === 0) return
    try {
      const XLSX = await import('xlsx')
      
      const dataRows = items.map(item => {
        const isDynamic = item.originalData != null
        const rowData = {}
        
        dynamicCols.forEach(col => {
          rowData[col] = isDynamic ? item.originalData[col] : item[col]
        })
        
        rowData['Comptage 1'] = item.c1 || ''
        rowData['Comptage 2'] = item.c2 || ''
        rowData['Comptage 3'] = item.c3 || ''
        rowData['Location'] = item.location || ''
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
              onChange={e => { setSearch(e.target.value); load(1, e.target.value, filters) }}
            />
            {search && (
              <button onClick={() => { setSearch(''); load(1, '', filters) }}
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
                setFilters(nf); load(1, search, nf)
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
                setFilters(nf); load(1, search, nf)
              }}
            />
            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider pl-1 border-l border-gray-100">À</span>
            <input 
              type="date" 
              className="text-[11px] bg-transparent border-none outline-none text-gray-700 font-medium p-0"
              value={filters.date_to}
              onChange={e => {
                const nf = { ...filters, date_to: e.target.value }
                setFilters(nf); load(1, search, nf)
              }}
            />
          </div>
        </div>

        <p className="text-xs text-ios-gray">{total.toLocaleString()} items</p>
      </div>

      {/* List as Table */}
      <div className="flex-1 overflow-y-auto">
        <div className="mx-[20px] bg-white border border-gray-100 shadow-[0_8px_40px_rgb(0,0,0,0.04)] rounded-[24px] overflow-hidden">
          {items.length === 0 && !loading && (
            <div className="flex flex-col items-center py-12 gap-2 text-ios-gray">
              <Package size={40} className="opacity-30" />
              <p className="text-sm">Aucun article trouvé</p>
            </div>
          )}
          {items.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse whitespace-nowrap">
                <thead>
                  <tr className="bg-gray-50/80 border-b border-gray-200 text-center">
                    <th className="px-5 py-4 w-12 text-center text-[11px] font-bold text-gray-400 uppercase tracking-widest bg-gray-50/50">N°</th>
                    {dynamicCols.map((col, i) => (
                      <th key={i} className="px-5 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-widest text-left">{col}</th>
                    ))}
                    <th className="px-6 py-4 text-[11px] font-bold text-blue-500 uppercase tracking-widest border-l border-gray-200 bg-blue-50/30">Comptage 1</th>
                    <th className="px-6 py-4 text-[11px] font-bold text-purple-500 uppercase tracking-widest border-l border-gray-200 bg-purple-50/30">Comptage 2</th>
                    <th className="px-6 py-4 text-[11px] font-bold text-green-500 uppercase tracking-widest border-l border-gray-200 bg-green-50/30">Comptage 3</th>
                    <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-widest border-l border-gray-200">Location</th>
                    <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-widest bg-gray-50/50">U.M.</th>
                    <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-widest text-right">État</th>
                    <th className="px-6 py-4 text-[11px] font-bold text-gray-400 uppercase tracking-widest text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100/60">
                  {items.map((item, i) => <ItemRow key={item.id} item={item} index={(page - 1) * 20 + i + 1} dynamicCols={dynamicCols} onSelect={openItem} />)}
                </tbody>
              </table>
            </div>
          )}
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
              .print-wrapper { position: static !important; background: white !important; display: block !important; }
              .print-inner { position: static !important; width: 100% !important; max-width: none !important; height: auto !important; min-height: 0 !important; box-shadow: none !important; padding: 0 !important; margin: 0 !important; overflow: visible !important; border: none !important; }
              @page { size: auto; margin: 5mm; }
            }
          `}</style>
          
          <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm print-wrapper">
            <div className="bg-white rounded-2xl w-[90%] max-w-2xl flex flex-col overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200 print-inner">
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50 no-print">
                <div className="flex items-center gap-3">
                  <Printer className="text-gray-800" size={24} />
                  <div>
                    <h2 className="text-lg font-bold text-gray-900">Impression du Ticket</h2>
                    <p className="text-xs text-gray-500">Format : Étiquette Magasin (100x50mm)</p>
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
                {/* The Ticket Layout */}
                <div id="print-section" className="bg-white w-[102mm] h-[50mm] border-[2px] border-black p-[6px] flex flex-col justify-between font-sans text-black relative print-inner" style={{ boxSizing: 'border-box', fontFamily: 'Arial, sans-serif' }}>
                  
                  <div className="flex justify-between items-start">
                    {/* Left: Barcodes */}
                    <div className="flex flex-col gap-1.5 pt-0.5 pl-0.5">
                      <div className="flex flex-col items-center">
                        <img src={`https://bwipjs-api.metafloor.com/?bcid=code128&text=${encodeURIComponent(ticketToPrint.part_number || 'N/A')}&scale=2&height=7`} alt="Part Number" className="h-6 object-fill" style={{ filter: 'contrast(1.5)' }} />
                        <span className="text-[9px] font-bold mt-[1px] tracking-wide">{ticketToPrint.part_number || 'N/A'}</span>
                      </div>
                      <div className="flex flex-col items-center">
                        <img src={`https://bwipjs-api.metafloor.com/?bcid=code128&text=${encodeURIComponent(ticketToPrint.serial_number || ticketToPrint.batch_number || 'N/A')}&scale=2&height=7`} alt="Serial/Batch" className="h-6 object-fill" style={{ filter: 'contrast(1.5)' }} />
                        <span className="text-[9px] font-bold mt-[1px] tracking-wide">{ticketToPrint.serial_number || ticketToPrint.batch_number || 'N/A'}</span>
                      </div>
                    </div>
                    
                    {/* Right: Logos & Info */}
                    <div className="flex flex-col items-end text-right pr-0.5">
                      <img src="/air.png" alt="Air Algerie" className="h-5 object-contain mb-0.5" style={{ filter: 'brightness(0)' }} />
                      <p className="text-[6.5px] font-bold uppercase leading-tight w-24 text-center">Division Maintenance & Réparation des Aéronefs (DMRA)</p>
                      
                      <div className="mt-2.5 flex flex-col items-center w-full">
                        <span className="text-[8px] font-bold">Cabinet Azouaou</span>
                        {Number(ticketToPrint.unit_price) <= 60000 ? (
                          <div className="bg-[#333] text-white px-5 py-[1px] rounded-[4px] font-bold text-[12px] mt-0.5">
                            F.V
                          </div>
                        ) : (
                          <div className="h-5"></div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Bottom: Description Box */}
                  <div className="border-[1.5px] border-black rounded-[6px] px-2 py-1 flex flex-col justify-between mt-1 h-[14mm]">
                    <p className="font-bold text-[11px] truncate w-full leading-none">{ticketToPrint.description}</p>
                    <div className="flex justify-between items-center text-[10px] font-bold mb-[1px]">
                      <span>Soc AH</span>
                      <span>Mag : {ticketToPrint.store}</span>
                      <span>Pos : {ticketToPrint.location || 'N/A'}</span>
                    </div>
                  </div>

                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
