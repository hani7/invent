import { useState, useEffect } from 'react'
import api from '../api/axios'
import localforage from 'localforage'

export function ItemsZonesPage() {
  const [data, setData] = useState(null)
  
  const [stats, setStats] = useState({
    BO1: { zones: 0, articles: 0, pct: 0, scanned: 0 },
    CO1: { zones: 0, articles: 0, pct: 0, scanned: 0 },
    EO1: { zones: 0, articles: 0, pct: 0, scanned: 0 },
    TO1: { zones: 0, articles: 0, pct: 0, scanned: 0 },
    totalItems: 0
  })
  
  useEffect(() => {
    const loadRealData = async () => {
      try {
        const sheets = await localforage.getItem('excel_parsed_sheets') || {}
        
        let newStats = {
          BO1: { zones: 0, articles: 0, pct: 0, scanned: 0 },
          CO1: { zones: 0, articles: 0, pct: 0, scanned: 0 },
          EO1: { zones: 0, articles: 0, pct: 0, scanned: 0 },
          TO1: { zones: 0, articles: 0, pct: 0, scanned: 0 }
        }
        let grandTotal = 0
        
        const findKey = (row, words) => {
          if (!row) return null
          return Object.keys(row).find(k => {
             const key = k.toLowerCase().replace(/[^a-z0-9]/g, '')
             return words.some(w => key.includes(w.toLowerCase()))
          })
        }

        for (const store of ['BO1', 'CO1', 'EO1', 'TO1']) {
          const rows = sheets[store] || []
          newStats[store].articles = rows.length
          grandTotal += rows.length
          
          if (rows.length > 0) {
            const locKey = findKey(rows[0], ['location', 'loc', 'zone', 'emplac', 'bin'])
            if (locKey) {
              const uniqueZones = new Set()
              rows.forEach(r => {
                if (r[locKey]) uniqueZones.add(String(r[locKey]).trim())
              })
              newStats[store].zones = uniqueZones.size
            }
            newStats[store].scanned = rows.filter(r => r['_c1'] || r['_c2'] || r['_c3']).length
          }
        }

        for (const store of ['BO1', 'CO1', 'EO1', 'TO1']) {
           newStats[store].pct = grandTotal > 0 ? (newStats[store].articles / grandTotal) * 100 : 0
        }

        setStats({ ...newStats, totalItems: grandTotal })

      } catch (e) {
        console.error("Failed to parse real excel data for dashboard", e)
      }
    }
    loadRealData()
  }, [])

  const fmt = (n) => new Intl.NumberFormat('fr-FR').format(n).replace(/,/g, ' ')
  
  const getCount = (store) => stats[store].scanned
  const getPct = (store) => stats[store].articles > 0 ? Math.min(Math.round((getCount(store) / stats[store].articles) * 100 * 10) / 10, 100) : 0

  return (
    <div className="w-full px-[20px] py-8">
      
      {/* Top Red Banners */}
      <div className="grid grid-cols-4 gap-6 mb-10">
        <div className="col-span-3 bg-gradient-to-r from-[#990000] to-[#cc0000] text-white text-center font-bold py-3 text-[19px] shadow-[0_4px_14px_rgba(204,0,0,0.2)] rounded-[20px] tracking-wide">
          STATIONS DAH (ALG - Alger)
        </div>
        <div className="col-span-1 bg-gradient-to-l from-[#990000] to-[#cc0000] text-white text-center font-bold py-3 text-[19px] shadow-[0_4px_14px_rgba(204,0,0,0.2)] rounded-[20px] tracking-wide">
          Total Items = {fmt(stats.totalItems)}
        </div>
      </div>
      
      {/* 4 Columns Data Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        
        {/* BO1 */}
        <div className="flex flex-col gap-4">
          <div className="bg-white border border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_12px_40px_rgb(0,0,0,0.08)] hover:-translate-y-1 transition-all duration-300 p-8 flex flex-col items-center text-center rounded-[24px] relative overflow-hidden group">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#cc0000] to-red-400 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            
            <h2 className="text-[18px] font-bold text-gray-900 tracking-tight">| Magasin BO1 |</h2>
            <p className="text-[13px] font-medium text-gray-400 mt-1 uppercase tracking-wider">(Principal)</p>
            
            <div className="h-8"></div> {/* Spacer */}
            
            <div className="mt-4 space-y-1">
               <p className="text-[#cc0000] font-bold text-[20px]">{fmt(stats.BO1.zones)} zones</p>
               <p className="text-gray-800 font-medium text-[15px]">{fmt(stats.BO1.articles)} articles</p>
            </div>
            
            <div className="mt-6 space-y-0.5">
               <p className="text-[13px] text-gray-500">Volume Global</p>
               <p className="text-[17px] font-bold text-gray-900">{stats.BO1.pct.toFixed(1).replace('.', ',')} %</p>
            </div>
          </div>
          
          {/* Scan Progress */}
          <div className="bg-white border border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-6 rounded-[24px] flex flex-col items-center">
             <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-1">Produits Scannés</p>
             <p className="text-gray-900 font-black text-[22px]">{fmt(getCount('BO1'))}</p>
             
             <div className="w-full bg-gray-100 rounded-full h-2 mt-4 mb-2 overflow-hidden shadow-inner">
                <div className="bg-gradient-to-r from-blue-500 to-indigo-600 h-full rounded-full transition-all duration-1000 ease-out" style={{ width: `${getPct('BO1')}%` }}></div>
             </div>
             <p className="text-[13px] font-bold text-indigo-600 mt-1">{getPct('BO1')}% <span className="text-gray-400 font-medium ml-1">Avancement</span></p>
          </div>
        </div>

        {/* CO1 */}
        <div className="flex flex-col gap-4">
          <div className="bg-white border border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_12px_40px_rgb(0,0,0,0.08)] hover:-translate-y-1 transition-all duration-300 p-8 flex flex-col items-center text-center rounded-[24px] relative overflow-hidden group">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#cc0000] to-red-400 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            
            <h2 className="text-[18px] font-bold text-gray-900 tracking-tight">| Magasin CO1 |</h2>
            <p className="text-[13px] font-medium text-gray-400 mt-1 uppercase tracking-wider">(Secondaire)</p>
            
            <div className="h-8"></div>
            
            <div className="mt-4 space-y-1">
               <p className="text-[#cc0000] font-bold text-[20px]">{fmt(stats.CO1.zones)} zones</p>
               <p className="text-gray-800 font-medium text-[15px]">{fmt(stats.CO1.articles)} articles</p>
            </div>
            
            <div className="mt-6 space-y-0.5">
               <p className="text-[13px] text-gray-500">Volume Global</p>
               <p className="text-[17px] font-bold text-gray-900">{stats.CO1.pct.toFixed(1).replace('.', ',')} %</p>
            </div>
          </div>
          
          {/* Scan Progress */}
          <div className="bg-white border border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-6 rounded-[24px] flex flex-col items-center">
             <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-1">Produits Scannés</p>
             <p className="text-gray-900 font-black text-[22px]">{fmt(getCount('CO1'))}</p>
             
             <div className="w-full bg-gray-100 rounded-full h-2 mt-4 mb-2 overflow-hidden shadow-inner">
                <div className="bg-gradient-to-r from-blue-500 to-indigo-600 h-full rounded-full transition-all duration-1000 ease-out" style={{ width: `${getPct('CO1')}%` }}></div>
             </div>
             <p className="text-[13px] font-bold text-indigo-600 mt-1">{getPct('CO1')}% <span className="text-gray-400 font-medium ml-1">Avancement</span></p>
          </div>
        </div>

        {/* EO1 */}
        <div className="flex flex-col gap-4">
          <div className="bg-white border border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_12px_40px_rgb(0,0,0,0.08)] hover:-translate-y-1 transition-all duration-300 p-8 flex flex-col items-center text-center rounded-[24px] relative overflow-hidden group">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#cc0000] to-red-400 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            
            <h2 className="text-[18px] font-bold text-gray-900 tracking-tight">| Magasin EO1 |</h2>
            <p className="text-[13px] font-medium text-gray-400 mt-1 uppercase tracking-wider">(Équipements)</p>
            <p className="text-[12px] text-gray-500 mt-2 leading-tight">Équipements & Consommables d'Aéronefs</p>
            
            <div className="mt-5 space-y-1">
               <p className="text-[#cc0000] font-bold text-[20px]">{fmt(stats.EO1.zones)} zones</p>
               <p className="text-gray-800 font-medium text-[15px]">{fmt(stats.EO1.articles)} articles</p>
            </div>
            
            <div className="mt-6 space-y-0.5">
               <p className="text-[13px] text-gray-500">Volume Global</p>
               <p className="text-[17px] font-bold text-gray-900">{stats.EO1.pct.toFixed(1).replace('.', ',')} %</p>
            </div>
          </div>

          {/* Scan Progress */}
          <div className="bg-white border border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-6 rounded-[24px] flex flex-col items-center">
             <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-1">Produits Scannés</p>
             <p className="text-gray-900 font-black text-[22px]">{fmt(getCount('EO1'))}</p>
             
             <div className="w-full bg-gray-100 rounded-full h-2 mt-4 mb-2 overflow-hidden shadow-inner">
                <div className="bg-gradient-to-r from-blue-500 to-indigo-600 h-full rounded-full transition-all duration-1000 ease-out" style={{ width: `${getPct('EO1')}%` }}></div>
             </div>
             <p className="text-[13px] font-bold text-indigo-600 mt-1">{getPct('EO1')}% <span className="text-gray-400 font-medium ml-1">Avancement</span></p>
          </div>
        </div>

        {/* TO1 */}
        <div className="flex flex-col gap-4">
          <div className="bg-white border border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_12px_40px_rgb(0,0,0,0.08)] hover:-translate-y-1 transition-all duration-300 p-8 flex flex-col items-center text-center rounded-[24px] relative overflow-hidden group">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#cc0000] to-red-400 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            
            <h2 className="text-[18px] font-bold text-gray-900 tracking-tight">| Magasin TO1 |</h2>
            <p className="text-[13px] font-medium text-gray-400 mt-1 uppercase tracking-wider">(Outillage)</p>
            <p className="text-[12px] text-gray-500 mt-2 leading-tight">Outillage de Maintenance (Tools)</p>
            
            <div className="mt-5 space-y-1">
               <p className="text-[#cc0000] font-bold text-[20px]">{fmt(stats.TO1.zones)} zones</p>
               <p className="text-gray-800 font-medium text-[15px]">{fmt(stats.TO1.articles)} articles</p>
            </div>
            
            <div className="mt-6 space-y-0.5">
               <p className="text-[13px] text-gray-500">Volume Global</p>
               <p className="text-[17px] font-bold text-gray-900">{stats.TO1.pct.toFixed(1).replace('.', ',')} %</p>
            </div>
          </div>

          {/* Scan Progress */}
          <div className="bg-white border border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-6 rounded-[24px] flex flex-col items-center relative overflow-hidden">
             {getPct('TO1') === 100 && (
               <div className="absolute inset-0 bg-green-50 opacity-50 z-0"></div>
             )}
             
             <div className="z-10 flex flex-col items-center w-full">
               <p className={`text-[11px] font-bold uppercase tracking-widest mb-1 ${getPct('TO1') === 100 ? 'text-green-600' : 'text-gray-400'}`}>Produits Scannés</p>
               <p className="text-gray-900 font-black text-[22px]">{fmt(getCount('TO1'))}</p>
               
               <div className="w-full bg-gray-100 rounded-full h-2 mt-4 mb-2 overflow-hidden shadow-inner">
                  <div className={`h-full rounded-full transition-all duration-1000 ease-out ${getPct('TO1') === 100 ? 'bg-gradient-to-r from-green-400 to-green-600' : 'bg-gradient-to-r from-blue-500 to-indigo-600'}`} style={{ width: `${getPct('TO1')}%` }}></div>
               </div>
               <p className={`text-[13px] font-bold mt-1 ${getPct('TO1') === 100 ? 'text-green-600' : 'text-indigo-600'}`}>
                 {getPct('TO1')}% <span className={`${getPct('TO1') === 100 ? 'text-green-600/70' : 'text-gray-400'} font-medium ml-1`}>{getPct('TO1') === 100 ? 'Terminé' : 'Avancement'}</span>
               </p>
             </div>
          </div>
        </div>

      </div>
    </div>
  )
}
