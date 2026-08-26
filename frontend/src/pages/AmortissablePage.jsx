import React, { useState, useEffect } from 'react'
import { TableVirtuoso } from 'react-virtuoso'
import { Upload, Search, FileSpreadsheet, Loader2, Trash2, TrendingDown, Calculator, Calendar, DollarSign, MapPin, Package, ChevronRight, ArrowLeft, Building2, Briefcase, Users, Monitor, Presentation, BookOpen, QrCode, Printer } from 'lucide-react'
import { iOSCard } from '../components/iOSCard'
import { iOSModalSheet } from '../components/iOSModalSheet'

// ─── Bureaux / Emplacements ───────────────────────────────────────────────────
const BASE_BUREAUX = [
  { label: 'Direction', description: 'Direction Générale', color: '#cc0000', bg: 'bg-red-50', border: 'border-red-100', icon: Briefcase },
  { label: 'Comptabilité', description: 'Service Financier', color: '#1d4ed8', bg: 'bg-blue-50', border: 'border-blue-100', icon: Calculator },
  { label: 'Ressources Humaines', description: 'Gestion du personnel', color: '#15803d', bg: 'bg-green-50', border: 'border-green-100', icon: Users },
  { label: 'Informatique', description: 'Support IT et Serveurs', color: '#9333ea', bg: 'bg-purple-50', border: 'border-purple-100', icon: Monitor },
  { label: 'Salle de Réunion', description: 'Conférence Principale', color: '#d97706', bg: 'bg-amber-50', border: 'border-amber-100', icon: Presentation },
  { label: 'Accueil', description: 'Réception et Secrétariat', color: '#0891b2', bg: 'bg-cyan-50', border: 'border-cyan-100', icon: BookOpen },
]

// Generate 50 mock bureaus
const BUREAUX = Array.from({ length: 50 }).map((_, i) => {
  const base = BASE_BUREAUX[i % BASE_BUREAUX.length];
  return {
    id: `BUR-${String(i + 1).padStart(3, '0')}`,
    label: `${base.label} ${Math.floor(i / BASE_BUREAUX.length) + 1}`,
    description: `Zone ${String.fromCharCode(65 + (i % 26))} - ${base.description}`,
    color: base.color,
    bg: base.bg,
    border: base.border,
    icon: base.icon,
  }
})

// Generate mock equipment for the 50 bureaus
const equipmentByBureau = {}
BUREAUX.forEach((bureau, index) => {
  const count = (index % 5) + 1; // 1 to 5 items per bureau
  const items = [];
  const etats = ['BON', 'BON', 'BON', 'RÉPARATION', 'HORS SERVICE'];
  
  for(let i = 0; i < count; i++) {
    items.push({
      id: `${bureau.id}-EQ-${i}`,
      ref: `REF-${bureau.id.replace('BUR-', '')}-${1000 + i}`,
      designation: `Équipement Standard ${i+1}`,
      qte: (i % 3) + 1,
      etat: etats[(index + i) % etats.length]
    });
  }
  equipmentByBureau[bureau.id] = items;
});

// ─── Vue Emplacement (grille de cartes) ───────────────────────────────────────
function EmplacementView() {
  const [selectedBureau, setSelectedBureau] = useState(null)
  const [bureauSearch, setBureauSearch] = useState('')
  const [globalBureauSearch, setGlobalBureauSearch] = useState('')
  const [printMode, setPrintMode] = useState(null) // 'A4' | 'QR' | null

  // Fix for blank pages: add print-wrapper to the main view so it doesn't get hidden
  // Fermeture des modales avec la touche Echap (Escape)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (printMode) {
          setPrintMode(null)
        } else if (selectedBureau) {
          setSelectedBureau(null)
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [printMode, selectedBureau])

  const ETAT_STYLE = {
    'BON': 'bg-green-100 text-green-700',
    'RÉPARATION': 'bg-amber-100 text-amber-700',
    'HORS SERVICE': 'bg-red-100 text-red-700',
  }

  const bureau = selectedBureau ? BUREAUX.find(b => b.id === selectedBureau) : null;
  const items = bureau ? (equipmentByBureau[selectedBureau] || []).filter(eq =>
      bureauSearch === '' ||
      eq.ref.toLowerCase().includes(bureauSearch.toLowerCase()) ||
      eq.designation.toLowerCase().includes(bureauSearch.toLowerCase())
  ) : [];

  const filteredBureaux = BUREAUX.filter(b => 
    globalBureauSearch === '' ||
    b.label.toLowerCase().includes(globalBureauSearch.toLowerCase()) || 
    b.description.toLowerCase().includes(globalBureauSearch.toLowerCase()) ||
    b.id.toLowerCase().includes(globalBureauSearch.toLowerCase())
  );

  return (
    <div className="space-y-5 print:space-y-0 print:p-0 print:m-0">
      
      {/* Hide everything except the print overlay during print */}
      <div className="no-print space-y-5">
        {/* Full width search bar */}
        <div className="bg-white p-2.5 rounded-[24px] border border-gray-100 shadow-sm flex items-center">
        <div className="relative flex-1 group">
          <Search size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#cc0000] transition-colors" />
          <input
            type="text"
            placeholder="Rechercher un bureau..."
            className="w-full pl-[52px] pr-5 py-3.5 bg-gray-50/50 border border-gray-200 rounded-[16px] text-[14px] font-medium focus:outline-none focus:ring-4 focus:ring-[#cc0000]/10 focus:border-[#cc0000] transition-all text-gray-900 placeholder-gray-400"
            value={globalBureauSearch}
            onChange={e => setGlobalBureauSearch(e.target.value)}
          />
        </div>
      </div>

      <p className="text-sm text-gray-400 font-medium px-1">Sélectionnez un bureau pour voir les équipements qu'il contient.</p>
      
      {/* Grid of smaller cards */}
      {filteredBureaux.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 bg-white border border-gray-200 rounded-[16px]">
          <Search size={40} className="text-gray-200 mb-3" />
          <p className="text-[14px] text-gray-500 font-semibold">Aucun bureau trouvé</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {filteredBureaux.map(bureau => {
          const Icon = bureau.icon
          const count = (equipmentByBureau[bureau.id] || []).length
          return (
            <button
              key={bureau.id}
              onClick={() => { setSelectedBureau(bureau.id); setBureauSearch(''); }}
              className={`group text-left bg-white rounded-[16px] border ${bureau.border} p-3.5 shadow-sm hover:shadow-md transition-all duration-200 hover:-translate-y-1 cursor-pointer flex flex-col h-full`}
            >
              <div className="flex items-start justify-between mb-3">
                <div className={`w-9 h-9 rounded-[10px] ${bureau.bg} flex items-center justify-center`}>
                  <Icon size={18} style={{ color: bureau.color }} />
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gray-100 text-gray-500">
                  {count} équip.
                </span>
              </div>
              <div className="mt-auto">
                <p className="font-bold text-gray-900 text-[13px] leading-tight">{bureau.label}</p>
                <div className="flex items-center gap-1 mt-2" style={{ color: bureau.color }}>
                  <MapPin size={10} />
                  <span className="text-[10px] font-bold">{bureau.id}</span>
                </div>
              </div>
            </button>
          )
        })}
        </div>
      )}

      {/* Centered Popup Window for Details */}
      {!!selectedBureau && bureau && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/40 backdrop-blur-sm" onClick={() => setSelectedBureau(null)}>
          <div 
            className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl flex flex-col overflow-hidden animate-in fade-in zoom-in duration-200"
            onClick={e => e.stopPropagation()} // Prevent closing when clicking inside
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/50">
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-xl ${bureau.bg} flex items-center justify-center`}>
                  <bureau.icon size={24} style={{ color: bureau.color }} />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-900 leading-tight">{bureau.label}</h2>
                  <p className="text-sm text-gray-500 font-medium mt-0.5">{bureau.description}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPrintMode('QR')}
                  className="px-3 py-1.5 flex items-center gap-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-sm font-bold transition-colors"
                  title="Imprimer le QR Code"
                >
                  <QrCode size={16} />
                  QR Code
                </button>
                <button
                  onClick={() => setPrintMode('A4')}
                  className="px-3 py-1.5 flex items-center gap-2 bg-[#cc0000] hover:bg-[#a30000] text-white rounded-lg text-sm font-bold transition-colors"
                  title="Imprimer la fiche A4"
                >
                  <Printer size={16} />
                  Fiche A4
                </button>
                <div className="w-px h-6 bg-gray-200 mx-1"></div>
                <button
                  onClick={() => setSelectedBureau(null)}
                  className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-200 hover:bg-gray-300 text-gray-600 transition-colors font-bold"
                >
                  ✕
                </button>
              </div>
            </div>
            
            {/* Body */}
            <div className="p-6 overflow-y-auto max-h-[70vh]">
              <div className="relative group mb-5">
                <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#cc0000] transition-colors" />
                <input
                  type="text"
                  placeholder="Rechercher un équipement..."
                  className="w-full pl-12 pr-4 py-3.5 bg-white border border-gray-200 rounded-[12px] text-[14px] font-medium focus:outline-none focus:ring-2 focus:ring-[#cc0000]/20 focus:border-[#cc0000] transition-all shadow-sm"
                  value={bureauSearch}
                  onChange={e => setBureauSearch(e.target.value)}
                />
              </div>

              <p className="text-xs text-gray-400 font-semibold mb-3">{items.length} résultat(s) trouvé(s)</p>
              
              {items.length === 0 ? (
                <div className="flex flex-col items-center py-16 text-gray-300 border-2 border-dashed border-gray-100 rounded-2xl">
                  <Package size={48} className="mb-4 text-gray-200" />
                  <p className="text-[15px] text-gray-400 font-bold">Aucun équipement trouvé</p>
                </div>
              ) : (
                <div className="divide-y divide-gray-100 bg-white border border-gray-100 rounded-[12px] overflow-hidden shadow-sm">
                  {items.map(eq => (
                    <div key={eq.id} className="flex items-center gap-4 p-4 hover:bg-gray-50/60 transition-colors cursor-pointer">
                      <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor: bureau.color + '15' }}>
                        <Package size={20} style={{ color: bureau.color }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[14px] font-bold text-gray-900 truncate">{eq.ref}</p>
                        <p className="text-[12px] text-gray-500 truncate mt-0.5">{eq.designation}</p>
                      </div>
                      <div className="flex flex-col items-end gap-1.5 shrink-0">
                        <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${ETAT_STYLE[eq.etat] || 'bg-gray-100 text-gray-500'}`}>{eq.etat}</span>
                        <span className="text-[12px] font-bold text-gray-400">Qté: {eq.qte}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      </div> {/* End of no-print wrapper */}

      {/* ─── OVERLAY D'IMPRESSION ─── */}
      {printMode && bureau && (
        <>
          <style>{`
            @media print {
              /* Remove all items with no-print from the document flow completely */
              .no-print { display: none !important; }
              
              /* Hide app header and nav directly */
              header, nav { display: none !important; }

              /* CRITICAL: Reset ALL layout constraints */
              html, body, #root, .h-screen, main, .overflow-hidden, .overflow-y-auto, .fixed, .inset-0, .p-\\[40px\\] {
                height: auto !important;
                min-height: 100vh !important;
                overflow: visible !important;
                position: static !important;
                transform: none !important;
                padding: 0 !important;
                margin: 0 !important;
                background: white !important;
              }
              
              /* Un-lock the print wrappers so they flow naturally as a printable document */
              .print-wrapper {
                position: static !important;
                background: white !important;
                display: block !important;
              }
              
              .print-inner {
                position: static !important;
                width: 100% !important;
                max-width: none !important;
                height: auto !important;
                min-height: 0 !important;
                box-shadow: none !important;
                padding: 0 !important;
                margin: 0 !important;
                overflow: visible !important;
                border: none !important;
              }

              @page { margin: 1cm; size: auto; }
            }
          `}</style>
          
          <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm print-wrapper">
            <div className="bg-white rounded-2xl w-[90%] max-w-4xl h-[85vh] flex flex-col overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200 print-inner">
              
              {/* Header Preview */}
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50 no-print">
                <div className="flex items-center gap-3">
                  <Printer className="text-[#cc0000]" size={24} />
                  <div>
                    <h2 className="text-lg font-bold text-gray-900">Prévisualisation de l'impression</h2>
                    <p className="text-sm text-gray-500">Format : {printMode === 'A4' ? 'Fiche A4' : 'Étiquettes QR'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <button onClick={() => setPrintMode(null)} className="px-4 py-2 rounded-lg font-bold text-gray-600 bg-gray-200 hover:bg-gray-300 transition-colors">
                    Annuler
                  </button>
                  <button onClick={() => window.print()} className="px-5 py-2 rounded-lg font-bold text-white bg-[#cc0000] hover:bg-[#a30000] transition-colors flex items-center gap-2 shadow-md">
                    <Printer size={18} /> Lancer l'impression
                  </button>
                </div>
              </div>

              {/* Preview Content (This is what gets printed) */}
              <div className="flex-1 overflow-y-auto bg-gray-50 p-8 flex justify-center print-inner">
                <div id="print-section" className="bg-white p-10 w-full max-w-[210mm] min-h-[297mm] shadow-sm border border-gray-200 print-inner">
                  
                  {/* Header Commun et Infos Bureau (Seulement pour A4) */}
                  {printMode === 'A4' && (
                    <>
                      {/* Header Commun pour l'impression */}
                      <div className="flex justify-between items-start border-b-2 border-red-700 pb-6 mb-8">
                        <img src="/air.png" alt="Air Algerie" className="h-12 object-contain" style={{ filter: 'brightness(0)' }} />
                        <div className="text-right">
                          <h1 className="text-xl font-black text-gray-900 uppercase tracking-widest">
                            Fiche d'Inventaire
                          </h1>
                          <p className="text-sm font-bold text-gray-500 mt-1">Date: {new Date().toLocaleDateString('fr-DZ')}</p>
                        </div>
                      </div>

                      {/* Infos Bureau */}
                      <div className="bg-gray-50 border border-gray-200 p-4 rounded-lg mb-8 flex items-center justify-between">
                        <div className="flex items-center gap-6">
                          <div className="w-16 h-16 bg-white border border-gray-100 rounded-xl flex items-center justify-center">
                            <bureau.icon size={32} className="text-gray-400" />
                          </div>
                          <div>
                            <h2 className="text-2xl font-bold text-gray-900 leading-tight">{bureau.label}</h2>
                            <p className="text-gray-600 font-medium">ID: {bureau.id} • {bureau.description}</p>
                          </div>
                        </div>
                        <div className="text-right pr-2">
                          <span className="text-xs font-black tracking-widest text-gray-500 uppercase">Cabinet Azouaou</span>
                        </div>
                      </div>
                    </>
                  )}

                  {/* Mode A4: Table des équipements */}
                  {printMode === 'A4' && (
                    <>
                      <table className="w-full text-left border-collapse mb-16">
                        <thead>
                          <tr className="bg-gray-100 border-y border-gray-300">
                            <th className="py-3 px-4 font-bold text-gray-700 uppercase text-xs">N°</th>
                            <th className="py-3 px-4 font-bold text-gray-700 uppercase text-xs">Référence</th>
                            <th className="py-3 px-4 font-bold text-gray-700 uppercase text-xs">Désignation</th>
                            <th className="py-3 px-4 font-bold text-gray-700 uppercase text-xs">Qté</th>
                            <th className="py-3 px-4 font-bold text-gray-700 uppercase text-xs">État</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                          {items.map((eq, i) => (
                            <tr key={eq.id}>
                              <td className="py-3 px-4 font-bold text-gray-500">{i + 1}</td>
                              <td className="py-3 px-4 font-bold text-gray-900">{eq.ref}</td>
                              <td className="py-3 px-4 text-sm text-gray-700">{eq.designation}</td>
                              <td className="py-3 px-4 font-bold text-gray-900">{eq.qte}</td>
                              <td className="py-3 px-4 text-xs font-bold uppercase text-gray-500">{eq.etat}</td>
                            </tr>
                          ))}
                          {items.length === 0 && (
                            <tr>
                              <td colSpan="5" className="py-8 text-center text-gray-400 font-medium">Aucun équipement enregistré dans ce bureau.</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </>
                  )}

                  {/* Mode QR: Code Unique Global */}
                  {printMode === 'QR' && (
                    <div className="flex flex-col items-center justify-center h-full min-h-[50vh]">
                      <div className="border-4 border-gray-900 rounded-3xl p-10 flex flex-col items-center bg-white shadow-sm max-w-md w-full">
                        <img src="/air.png" alt="Logo" className="h-8 object-contain mb-8" style={{ filter: 'brightness(0)' }} />
                        
                        {/* API Externe de génération de QR Code */}
                        <img 
                          src={`https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(
                            JSON.stringify({
                              bureau: bureau.id,
                              label: bureau.label,
                              total_items: items.length,
                              items: items.map(eq => `${eq.ref}`)
                            })
                          )}`} 
                          alt={`QR Global ${bureau.id}`}
                          className="w-64 h-64 mb-8"
                        />
                        
                        <div className="text-center w-full border-t-2 border-gray-100 pt-6">
                          <p className="font-black text-3xl text-gray-900 tracking-tight">{bureau.id}</p>
                          <p className="text-sm font-bold text-gray-500 uppercase tracking-widest mt-1">{items.length} Équipements inclus</p>
                        </div>
                      </div>
                    </div>
                  )}

                </div>
              </div>
            </div>
          </div>
        </>
      )}

    </div>
  )
}

// ─── Page principale ───────────────────────────────────────────────────────────
export function AmortissablePage() {
  const [activeTab, setActiveTab] = useState('donnees') // 'donnees' | 'emplacement'
  const [sheetData, setSheetData] = useState([])
  const [columns, setColumns] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)
  const [statusMsg, setStatusMsg] = useState('')
  const [fileName, setFileName] = useState('')
  const workerRef = React.useRef(null)

  const createWorker = () => {
    if (workerRef.current) workerRef.current.terminate()
    const worker = new Worker('/excel.worker.js')
    worker.onmessage = (e) => {
      const { type, data, parsedDataBySheet, sheetNames, sheetName, message } = e.data
      if (type === 'FIRST_SHEET_DONE') {
        // Fast path: first sheet is ready, show it immediately
        const rows = data || []
        const cols = rows.length > 0 ? Object.keys(rows[0]) : []
        setSheetData(rows)
        setColumns(cols)
        setLoading(false)
        setStatusMsg('')
      } else if (type === 'PARSE_DONE') {
        // All sheets done — take the first available sheet
        const firstSheet = sheetNames && sheetNames[0]
        const rows = (firstSheet && parsedDataBySheet && parsedDataBySheet[firstSheet]) || []
        const cols = rows.length > 0 ? Object.keys(rows[0]) : []
        setSheetData(rows)
        setColumns(cols)
        setLoading(false)
        setStatusMsg('')
      } else if (type === 'ERROR') {
        console.error('Worker error:', message)
        setLoading(false)
        setStatusMsg('Erreur lors du parsing.')
      }
    }
    workerRef.current = worker
    return worker
  }

  const handleFileUpload = (e) => {
    const file = e.target.files[0]
    if (!file) return
    setLoading(true)
    setFileName(file.name)
    setStatusMsg(`Analyse de "${file.name}"...`)
    setSheetData([])
    setColumns([])
    const reader = new FileReader()
    reader.onload = (ev) => {
      const worker = createWorker()
      worker.postMessage({ type: 'PARSE', buffer: ev.target.result }, [ev.target.result])
    }
    reader.onerror = () => { setLoading(false); setStatusMsg('Erreur de lecture.') }
    reader.readAsArrayBuffer(file)
  }

  const clearData = () => {
    setSheetData([])
    setColumns([])
    setFileName('')
    setSearch('')
    if (workerRef.current) workerRef.current.terminate()
    workerRef.current = null
  }

  const filteredData = sheetData.filter(row =>
    Object.values(row).some(val => String(val).toLowerCase().includes(search.toLowerCase()))
  )
  const totalRows = sheetData.length
  const numericCols = columns.filter(col =>
    sheetData.slice(0, 10).some(row => !isNaN(parseFloat(String(row[col]).replace(/\s/g, '').replace(',', '.'))) && row[col] !== '')
  )

  return (
    <div className="w-full px-[20px] py-8 space-y-6 print:p-0 print:m-0 print:space-y-0 print-wrapper">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-gray-200 no-print">
        <div>
          <h1 className="text-[28px] font-bold text-gray-900 tracking-tight flex items-center gap-3">
            <TrendingDown size={28} className="text-[#cc0000]" />
            AMORTISSABLE
          </h1>
          <p className="text-sm text-gray-400 mt-0.5">Gestion et visualisation des biens amortissables</p>
        </div>
        {activeTab === 'donnees' && (
          <div className="flex gap-2 items-center">
            {sheetData.length > 0 && (
              <button onClick={clearData} className="px-4 py-2.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 flex items-center transition-colors text-sm font-bold shadow-sm">
                <Trash2 size={18} className="mr-2" /> Vider
              </button>
            )}
            <label className="cursor-pointer px-4 py-2.5 rounded-lg bg-[#cc0000] hover:bg-[#a30000] text-white flex items-center transition-colors text-sm font-bold shadow-md">
              <Upload size={18} className="mr-2" />
              Importer le fichier
              <input type="file" accept=".xlsx, .xls, .csv" className="hidden" onChange={handleFileUpload} />
            </label>
          </div>
        )}
      </div>

      {/* Sub-menu tabs */}
      <div className="flex gap-2 no-print">
        <button
          onClick={() => setActiveTab('donnees')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-[13px] font-bold transition-all duration-200 ${activeTab === 'donnees' ? 'bg-gradient-to-r from-gray-900 to-black text-white shadow-md' : 'bg-white text-gray-500 hover:text-gray-900 hover:bg-gray-100 border border-gray-200'}`}
        >
          <FileSpreadsheet size={15} /> Données
        </button>
        <button
          onClick={() => setActiveTab('emplacement')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-[13px] font-bold transition-all duration-200 ${activeTab === 'emplacement' ? 'bg-gradient-to-r from-gray-900 to-black text-white shadow-md' : 'bg-white text-gray-500 hover:text-gray-900 hover:bg-gray-100 border border-gray-200'}`}
        >
          <MapPin size={15} /> Emplacement
        </button>
      </div>

      {/* ── TAB: EMPLACEMENT ── */}
      {activeTab === 'emplacement' && <EmplacementView />}

      {/* ── TAB: DONNÉES ── */}
      {activeTab === 'donnees' && (
        <>
          {loading && (
            <div className="flex items-center gap-3 text-gray-500 font-medium">
              <Loader2 size={20} className="animate-spin text-[#cc0000]" />
              <span>{statusMsg || 'Traitement en cours...'}</span>
            </div>
          )}

          {sheetData.length > 0 && !loading && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 flex items-center gap-4">
                <div className="w-11 h-11 rounded-xl bg-red-50 flex items-center justify-center shrink-0"><FileSpreadsheet size={22} className="text-[#cc0000]" /></div>
                <div><p className="text-xs text-gray-400 font-semibold uppercase tracking-wider">Total Biens</p><p className="text-2xl font-bold text-gray-900">{totalRows.toLocaleString('fr-DZ')}</p></div>
              </div>
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 flex items-center gap-4">
                <div className="w-11 h-11 rounded-xl bg-blue-50 flex items-center justify-center shrink-0"><Calculator size={22} className="text-blue-500" /></div>
                <div><p className="text-xs text-gray-400 font-semibold uppercase tracking-wider">Colonnes</p><p className="text-2xl font-bold text-gray-900">{columns.length}</p></div>
              </div>
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 flex items-center gap-4">
                <div className="w-11 h-11 rounded-xl bg-green-50 flex items-center justify-center shrink-0"><DollarSign size={22} className="text-green-500" /></div>
                <div><p className="text-xs text-gray-400 font-semibold uppercase tracking-wider">Champs Valeurs</p><p className="text-2xl font-bold text-gray-900">{numericCols.length}</p></div>
              </div>
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 flex items-center gap-4">
                <div className="w-11 h-11 rounded-xl bg-purple-50 flex items-center justify-center shrink-0"><Calendar size={22} className="text-purple-500" /></div>
                <div><p className="text-xs text-gray-400 font-semibold uppercase tracking-wider">Fichier</p><p className="text-sm font-bold text-gray-700 truncate max-w-[120px]" title={fileName}>{fileName || '—'}</p></div>
              </div>
            </div>
          )}

          {sheetData.length === 0 && !loading && (
            <div className="flex flex-col items-center justify-center py-24 bg-gray-50 border-2 border-dashed border-gray-200 rounded-2xl">
              <TrendingDown size={56} className="text-gray-300 mb-4" />
              <p className="text-gray-600 font-bold text-lg">Aucun fichier chargé</p>
              <p className="text-sm text-gray-400 mt-1">Importez un fichier Excel (.xlsx) contenant les biens amortissables.</p>
            </div>
          )}

          {sheetData.length > 0 && !loading && (
            <iOSCard>
              <div className="mb-6 relative group">
                <Search size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#cc0000] transition-colors" />
                <input type="text" placeholder="Rechercher un bien amortissable..." className="w-full pl-[52px] pr-5 py-3.5 bg-gray-50/50 border border-gray-200 rounded-[20px] text-[14px] font-medium focus:outline-none focus:ring-4 focus:ring-[#cc0000]/10 focus:border-[#cc0000] transition-all text-gray-900 placeholder-gray-400" value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
              <p className="text-xs text-gray-400 font-semibold mb-3 px-1">{filteredData.length.toLocaleString('fr-DZ')} résultat(s) sur {totalRows.toLocaleString('fr-DZ')}</p>
              <div className="overflow-hidden rounded-[24px] border border-gray-100 shadow-[0_8px_40px_rgb(0,0,0,0.04)] relative bg-white" style={{ height: '55vh' }}>
                {filteredData.length > 0 ? (
                  <TableVirtuoso
                    data={filteredData}
                    components={{
                      Table: (props) => <table {...props} className="w-full text-left border-collapse whitespace-nowrap" />,
                      TableRow: (props) => <tr {...props} className="hover:bg-red-50/30 border-b border-gray-100/60 transition-colors bg-white group" />,
                    }}
                    fixedHeaderContent={() => (
                      <tr className="relative z-20 shadow-sm bg-white/95 border-b border-gray-200">
                        <th className="px-5 py-4 w-12 text-center text-[11px] font-bold text-gray-400 uppercase tracking-widest bg-gray-50/50">N°</th>
                        {columns.map(col => <th key={col} className="px-6 py-4 text-[12px] font-bold text-gray-500 uppercase tracking-wider">{col}</th>)}
                      </tr>
                    )}
                    itemContent={(idx, row) => (
                      <>
                        <td className="px-5 py-3.5 text-center text-[12px] font-bold text-gray-400 border-r border-gray-50 bg-gray-50/30">{idx + 1}</td>
                        {columns.map(col => <td key={col} className="px-6 py-3.5 text-[13px] font-medium text-gray-700 truncate max-w-xs">{row[col]}</td>)}
                      </>
                    )}
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-center p-12">
                    <Search size={48} className="text-gray-200 mb-4" />
                    <p className="text-gray-500 font-semibold text-[15px]">Aucun résultat.</p>
                  </div>
                )}
              </div>
            </iOSCard>
          )}
        </>
      )}
    </div>
  )
}
