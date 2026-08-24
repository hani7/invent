import React, { useState } from 'react'
import { Search, Plus, Building2, MapPin, MoreVertical } from 'lucide-react'

const INITIAL_MAGASINS = [
  { id: 'BO1', name: 'Magasin Principal', location: 'Alger', zones: 32923 },
  { id: 'CO1', name: 'Magasin Secondaire', location: 'Alger', zones: 2316 },
  { id: 'EO1', name: 'Équipements & Consommables', location: 'Alger', zones: 345 },
  { id: 'TO1', name: 'Outillage de Maintenance', location: 'Alger', zones: 2040 },
]

export function MagasinsPage() {
  const [search, setSearch] = useState('')
  const [magasins, setMagasins] = useState(INITIAL_MAGASINS)

  const filteredMagasins = magasins.filter(m => 
    m.id.toLowerCase().includes(search.toLowerCase()) || 
    m.name.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="w-full px-[20px] py-8 space-y-6">
      
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-gray-200">
        <div>
          <h1 className="text-[28px] font-bold text-gray-900 tracking-tight">MAGASINS</h1>
          <p className="text-sm text-gray-500 font-medium">Gestion et configuration des entrepôts</p>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="relative group w-64">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#cc0000] transition-colors" />
            <input 
              type="text" 
              placeholder="Filtrer les magasins..." 
              className="w-full pl-11 pr-4 py-2.5 bg-white border border-gray-200 rounded-full text-[14px] font-medium focus:outline-none focus:ring-2 focus:ring-[#cc0000]/20 focus:border-[#cc0000] transition-all text-gray-900 shadow-sm"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          
          <button className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#990000] to-[#cc0000] text-white flex items-center gap-2 text-sm font-bold shadow-[0_4px_14px_rgba(204,0,0,0.3)] hover:shadow-[0_6px_20px_rgba(204,0,0,0.4)] hover:-translate-y-0.5 transition-all">
            <Plus size={18} />
            Ajouter un magasin
          </button>
        </div>
      </div>

      {/* Grid of Magasins */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 pt-4">
        {filteredMagasins.length > 0 ? (
          filteredMagasins.map(magasin => (
            <div key={magasin.id} className="bg-white border border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_12px_40px_rgb(0,0,0,0.08)] hover:-translate-y-1 transition-all duration-300 p-6 rounded-[24px] relative overflow-hidden group">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#cc0000] to-red-400 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              
              <div className="flex justify-between items-start mb-4">
                <div className="w-12 h-12 bg-red-50 text-[#cc0000] rounded-2xl flex items-center justify-center shadow-sm group-hover:bg-[#cc0000] group-hover:text-white transition-colors duration-300">
                  <Building2 size={24} />
                </div>
                <button className="text-gray-400 hover:text-gray-900 transition-colors p-1">
                  <MoreVertical size={20} />
                </button>
              </div>
              
              <h2 className="text-[22px] font-black text-gray-900 tracking-tight">{magasin.id}</h2>
              <p className="text-[14px] font-medium text-gray-500 mt-1 line-clamp-1">{magasin.name}</p>
              
              <div className="mt-6 space-y-3">
                <div className="flex items-center gap-2 text-[13px] text-gray-600 font-medium">
                  <MapPin size={16} className="text-gray-400" />
                  Station {magasin.location}
                </div>
                <div className="bg-gray-50 rounded-xl p-3 flex justify-between items-center border border-gray-100 group-hover:border-red-100 group-hover:bg-red-50/30 transition-colors duration-300">
                  <span className="text-[12px] font-bold text-gray-500 uppercase">Zones Actives</span>
                  <span className="text-[14px] font-bold text-gray-900">{magasin.zones.toLocaleString('fr-FR')}</span>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="col-span-full py-20 flex flex-col items-center justify-center text-gray-400">
            <Building2 size={48} className="mb-4 opacity-50" />
            <p className="text-[15px] font-medium">Aucun magasin trouvé.</p>
          </div>
        )}
      </div>

    </div>
  )
}
