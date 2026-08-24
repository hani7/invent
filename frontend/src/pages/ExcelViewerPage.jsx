import React, { useState, useEffect, useRef, useCallback } from 'react'
import { TableVirtuoso } from 'react-virtuoso'
import localforage from 'localforage'
import api from '../api/axios'
import { Upload, Search, FileSpreadsheet, Trash2, Loader2 } from 'lucide-react'
import { iOSCard } from '../components/iOSCard'

// Only these sheet tabs will be shown
const ALLOWED_SHEETS = ['BO1', 'CO1', 'EO1', 'TO1']

export function ExcelViewerPage({ activeTab = 'BO1', setActiveTab }) {
  const [sheets, setSheets] = useState([])
  const [sheetData, setSheetData] = useState([])
  const [hasWorkbook, setHasWorkbook] = useState(false)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [statusMsg, setStatusMsg] = useState('Chargement...')
  const [saveStatus, setSaveStatus] = useState('') // '', 'saving', 'saved', 'error'
  const workerRef = useRef(null)

  // --- Worker setup ---
  const createWorker = useCallback(() => {
    if (workerRef.current) workerRef.current.terminate()
    const worker = new Worker('/excel.worker.js')
    worker.onmessage = (e) => {
      const { type, sheetNames, parsedDataBySheet, totalDuplicates, message, sheetName, data } = e.data
      if (type === 'FIRST_SHEET_DONE') {
        const firstAllowed = sheetNames.includes(activeTab) ? activeTab : (sheetNames[0] || sheetName)
        setSheets(sheetNames)
        setHasWorkbook(true)
        if (sheetName === firstAllowed) {
          setSheetData(data)
          if (setActiveTab) setActiveTab(firstAllowed)
          setLoading(false)
          setStatusMsg('') // UI is ready!
        }
      } else if (type === 'PARSE_DONE') {
        
        if (totalDuplicates > 0) {
          setTimeout(() => alert(`Importation réussie !\n${totalDuplicates} lignes en double ont été détectées et supprimées automatiquement.`), 500);
        }

        // Filter to only allowed sheets: BOI, COI, EOI, TOI
        const visibleSheets = sheetNames.filter(name =>
          ALLOWED_SHEETS.includes(name.trim().toUpperCase())
        )
        const firstAllowed = visibleSheets.includes(activeTab) ? activeTab : (visibleSheets[0] || sheetNames[0])

        setSheets(visibleSheets)
        setHasWorkbook(true)

        // Save ALL parsed data to cache for instant loading everywhere
        localforage.setItem('excel_sheets', visibleSheets)
        localforage.setItem('excel_parsed_sheets', parsedDataBySheet)
        localforage.setItem('excel_activeSheet', firstAllowed)

        if (setActiveTab) setActiveTab(firstAllowed)
        setSheetData(parsedDataBySheet[firstAllowed] || [])
        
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
  }, [])

  useEffect(() => {
    const initCache = async () => {
      try {
        const cachedSheets = await localforage.getItem('excel_sheets')
        const cachedParsedSheets = await localforage.getItem('excel_parsed_sheets')
        
        if (cachedSheets && cachedParsedSheets) {
          setSheets(cachedSheets)
          
          const currentTab = cachedSheets.includes(activeTab) ? activeTab : cachedSheets[0]
          if (setActiveTab && currentTab !== activeTab) setActiveTab(currentTab)
            
          setSheetData(cachedParsedSheets[currentTab] || [])
          setHasWorkbook(true)
          setLoading(false)
          setStatusMsg('')
          return // Found in cache, instant load!
        }
      } catch (e) {
        console.error('Cache load failed', e)
      }
      
      // Fallback to server if cache empty
      fetchExcelFromServer()
    }
    
    createWorker()
    initCache()
    return () => { if (workerRef.current) workerRef.current.terminate() }
  }, [])

  // Sync sheetData when activeTab prop changes
  useEffect(() => {
    if (!hasWorkbook) return;
    const syncTab = async () => {
      try {
        const cachedParsedSheets = await localforage.getItem('excel_parsed_sheets')
        if (cachedParsedSheets && cachedParsedSheets[activeTab]) {
          setSheetData(cachedParsedSheets[activeTab])
          localforage.setItem('excel_activeSheet', activeTab)
        }
      } catch (e) {
        console.error('Failed to sync activeTab', e)
      }
    }
    syncTab()
  }, [activeTab, hasWorkbook])

  // --- Fetch from server (on page load) ---
  const fetchExcelFromServer = async () => {
    setLoading(true)
    setStatusMsg('Chargement depuis le serveur...')
    try {
      const res = await api.get('/excel/')
      if (res.data.url) {
        const fileRes = await fetch(res.data.url)
        const buffer = await fileRes.arrayBuffer()
        setStatusMsg('Analyse du fichier...')
        workerRef.current.postMessage({ type: 'PARSE', buffer }, [buffer])
      } else {
        setLoading(false)
        setStatusMsg('')
      }
    } catch (e) {
      console.error('Failed to load from server', e)
      setLoading(false)
      setStatusMsg('')
    }
  }

  // --- Local file upload (instant local read + explicit server save) ---
  const handleFileUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    setLoading(true)
    setSaveStatus('saving')
    setStatusMsg(`Analyse de "${file.name}"...`)
    setHasWorkbook(false)
    setSheetData([])
    setSheets([])

    // 1) Read locally → instant display (no server wait)
    const reader = new FileReader()
    reader.onload = (ev) => {
      const buffer = ev.target.result
      const worker = workerRef.current || createWorker()
      worker.postMessage({ type: 'PARSE', buffer }, [buffer])
    }
    reader.onerror = () => { setLoading(false); setStatusMsg('Erreur de lecture.') }
    reader.readAsArrayBuffer(file)

    // 2) Save to server (explicit, with feedback)
    try {
      const formData = new FormData()
      formData.append('file', file)
      await api.post('/excel/', formData)
      setSaveStatus('saved')
      setTimeout(() => setSaveStatus(''), 4000)
    } catch (err) {
      console.error('Server save failed:', err)
      setSaveStatus('error')
    }
  }

  // --- Clear ---
  const clearCache = async () => {
    setLoading(true)
    try {
      await api.delete('/excel/')
      await localforage.removeItem('excel_sheets')
      await localforage.removeItem('excel_parsed_sheets')
      await localforage.removeItem('excel_activeSheet')
      setHasWorkbook(false)
      setSheets([])
      setSheetData([])
      if (setActiveTab) setActiveTab('')
    } catch (e) {
      console.error('Failed to delete', e)
    } finally {
      setLoading(false)
    }
  }

  // --- Filter ---
  const filteredData = sheetData.filter(row =>
    Object.values(row).some(val =>
      String(val).toLowerCase().includes(search.toLowerCase())
    )
  )
  const columns = sheetData.length > 0 ? Object.keys(sheetData[0]) : []

  return (
    <div className="flex flex-col h-full w-full bg-[#FAFAFA]">
      {/* Header */}
      <div className="w-full px-[20px] pt-4 pb-1 space-y-3">
        <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[28px] font-bold text-gray-900 tracking-tight">SITUATION MAGASINS</h1>
          <p className="text-sm text-ios-gray">Visualiseur de données et fichiers Excel</p>
        </div>
        <div className="flex gap-2 items-center">
          {/* Save status badge */}
          {saveStatus === 'saving' && (
            <span className="flex items-center gap-1.5 text-xs font-semibold text-amber-600 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-full">
              <Loader2 size={13} className="animate-spin" /> Sauvegarde en cours...
            </span>
          )}
          {saveStatus === 'saved' && (
            <span className="flex items-center gap-1.5 text-xs font-semibold text-green-600 bg-green-50 border border-green-200 px-3 py-1.5 rounded-full">
              ✓ Fichier sauvegardé
            </span>
          )}
          {saveStatus === 'error' && (
            <span className="flex items-center gap-1.5 text-xs font-semibold text-red-600 bg-red-50 border border-red-200 px-3 py-1.5 rounded-full">
              ✗ Erreur de sauvegarde — relancez le serveur
            </span>
          )}
          {hasWorkbook && (
            <button onClick={clearCache} className="px-4 py-2.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 flex items-center transition-colors text-sm font-bold shadow-sm">
              <Trash2 size={18} className="mr-2" />
              Vider
            </button>
          )}
          <label className="cursor-pointer px-4 py-2.5 rounded-lg bg-[#cc0000] hover:bg-[#a30000] text-white flex items-center transition-colors text-sm font-bold shadow-md">
            <Upload size={18} className="mr-2" />
            Importer le fichier
            <input type="file" accept=".xlsx, .xls, .csv" className="hidden" onChange={handleFileUpload} />
          </label>
        </div>
      </div>

      </div>

      <div className="px-[20px] flex-1 pb-4 flex flex-col space-y-6">
        {/* Loading indicator */}
      {loading && (
        <div className="flex items-center gap-3 text-gray-500 font-medium">
          <Loader2 size={20} className="animate-spin text-[#cc0000]" />
          <span>{statusMsg || 'Traitement en cours...'}</span>
        </div>
      )}

      {/* Empty state */}
      {!hasWorkbook && !loading && (
        <div className="flex flex-col items-center justify-center py-24 bg-gray-50 border-2 border-dashed border-gray-200 rounded-2xl">
          <FileSpreadsheet size={56} className="text-gray-300 mb-4" />
          <p className="text-gray-600 font-bold text-lg">Aucun fichier chargé</p>
          <p className="text-sm text-gray-400 mt-1">Cliquez sur le bouton "Importer le fichier" pour charger depuis votre bureau.</p>
        </div>
      )}

      {/* Table */}
      {hasWorkbook && (
        <iOSCard>
          {/* Controls Row */}
          <div className="flex flex-col lg:flex-row gap-4 mb-6">
            {/* Segmented Control for Sheets */}
            <div className="flex bg-gray-100 p-1.5 rounded-[18px] self-start shadow-inner">
              {['BO1', 'CO1', 'EO1', 'TO1'].map(tab => (
                <button
                  key={tab}
                  onClick={() => {
                    if (setActiveTab) setActiveTab(tab)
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
            <div className="relative group flex-1">
              <Search size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#cc0000] transition-colors" />
              <input
                type="text"
                placeholder={`Rechercher dans la feuille "${activeTab}"...`}
                className="w-full pl-[52px] pr-5 py-3.5 bg-gray-50/50 border border-gray-200 rounded-[18px] text-[14px] font-medium focus:outline-none focus:ring-4 focus:ring-[#cc0000]/10 focus:border-[#cc0000] transition-all text-gray-900 placeholder-gray-400"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          {/* Data Table */}
          <div className="overflow-hidden rounded-[24px] border border-gray-100 shadow-[0_8px_40px_rgb(0,0,0,0.04)] relative bg-white" style={{ height: '65vh' }}>
            {!loading && filteredData.length > 0 ? (
              <TableVirtuoso
                data={filteredData}
                components={{
                  Table: (props) => <table {...props} className="w-full text-left border-collapse whitespace-nowrap" />,
                  TableRow: (props) => <tr {...props} className="hover:bg-gray-50/80 border-b border-gray-100/60 transition-colors bg-white group" />,
                }}
                fixedHeaderContent={() => (
                  <tr className="relative z-20 shadow-sm backdrop-blur-md bg-white/95 border-b border-gray-200">
                    <th className="px-5 py-4 w-12 text-center text-[11px] font-bold text-gray-400 uppercase tracking-widest bg-gray-50/50">N°</th>
                    {columns.map(col => (
                      <th key={col} className="px-6 py-4 text-[12px] font-bold text-gray-500 uppercase tracking-wider">{col}</th>
                    ))}
                  </tr>
                )}
                itemContent={(idx, row) => (
                  <>
                    <td className="px-5 py-3.5 text-center text-[12px] font-bold text-gray-400 border-r border-gray-50 bg-gray-50/30 group-hover:bg-gray-100/50 transition-colors">{idx + 1}</td>
                    {columns.map(col => (
                      <td key={col} className="px-6 py-3.5 text-[13px] font-medium text-gray-700 truncate max-w-xs">{row[col]}</td>
                    ))}
                  </>
                )}
              />
            ) : !loading ? (
              <div className="flex flex-col items-center justify-center h-full text-center p-12">
                <Search size={48} className="text-gray-200 mb-4" />
                <p className="text-gray-500 font-semibold text-[15px]">Aucune donnée trouvée.</p>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full gap-3">
                <Loader2 size={36} className="animate-spin text-[#cc0000]" />
                <p className="text-gray-500 font-medium">{statusMsg}</p>
              </div>
            )}
          </div>
        </iOSCard>
      )}
      </div>
    </div>
  )
}
