import React, { useState } from 'react';
import { Scale, Search } from 'lucide-react';

const UNITS = [
  { code: 'BE', label: 'Barrel / Bidon' },
  { code: 'BX', label: 'Box / Boîte' },
  { code: 'CA', label: 'Can / Cartouche / Botte' },
  { code: 'CM', label: 'Centimètre' },
  { code: 'CT', label: 'Carton' },
  { code: 'DR/M', label: 'Drum / Tambour' },
  { code: 'EA', label: 'Each / Unité (Pièce)' },
  { code: 'FA', label: 'Frame' },
  { code: 'FL', label: 'Flask / Flacon' },
  { code: 'FT', label: 'Feet / Pied (longueur)' },
  { code: 'GL', label: 'Gallon' },
  { code: 'GM', label: 'Gramme' },
  { code: 'GR', label: 'Gramme (Variante)' },
  { code: 'HU', label: 'Hundred / Centaine' },
  { code: 'IN', label: 'Inch / Pouce' },
  { code: 'KG', label: 'Kilogramme' },
  { code: 'KT', label: 'Kit' },
  { code: 'L', label: 'Litre' },
  { code: 'LB', label: 'Livre (Poids)' },
  { code: 'LI', label: 'Litre (Variante)' },
  { code: 'ME', label: 'Mètre' },
  { code: 'MM', label: 'Millimètre' },
  { code: 'PK', label: 'Pack / Paquet' },
  { code: 'RL', label: 'Roll / Rouleau' },
  { code: 'SM', label: 'Square Meter / Mètre carré' },
  { code: 'TU', label: 'Tube' },
  { code: 'USQ', label: 'US Quart / Quart US' },
];

export function TeamUnitsPage() {
  const [search, setSearch] = useState('');

  const filteredUnits = UNITS.filter(u => 
    u.label.toLowerCase().includes(search.toLowerCase()) || 
    u.code.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden relative">
      {/* Header & Search */}
      <div className="p-4 border-b border-gray-100 bg-gray-50 flex flex-col gap-4 z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center">
            <Scale size={20} />
          </div>
          <div>
            <h2 className="text-xl font-black text-gray-900 tracking-tight">Unités de mesure</h2>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">{UNITS.length} unités disponibles</p>
          </div>
        </div>
        
        <div className="relative w-full">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input 
            type="text" 
            placeholder="Rechercher une unité (ex: KG, L)..." 
            className="w-full pl-10 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#e3000f]/20 focus:border-[#e3000f] transition-all shadow-sm"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto bg-white border-t border-gray-100">
        {filteredUnits.length > 0 ? (
          <table className="w-full text-left text-sm text-gray-700">
            <thead className="bg-gray-50 border-b border-gray-100 text-gray-500 font-semibold uppercase text-[10px] tracking-wider sticky top-0 z-10">
              <tr>
                <th className="px-4 py-3 w-1/3">Code Unité</th>
                <th className="px-4 py-3">Libellé / Signification</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {filteredUnits.map((unit) => (
                <tr key={unit.code} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-4 py-3.5 font-black text-[#e3000f] text-sm">{unit.code}</td>
                  <td className="px-4 py-3.5 text-gray-800 font-bold text-xs">{unit.label}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <Scale size={48} className="text-gray-200 mb-3" />
            <p className="text-gray-500 font-semibold text-sm">Aucune unité trouvée.</p>
          </div>
        )}
      </div>
    </div>
  );
}
