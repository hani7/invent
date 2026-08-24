import { useState } from 'react'
import { Search } from 'lucide-react'
import { iOSCard } from '../components/iOSCard'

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
]

export function UnitsPage() {
  const [search, setSearch] = useState('')

  const filtered = UNITS.filter(u => 
    u.code.toLowerCase().includes(search.toLowerCase()) || 
    u.label.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="w-full px-[20px] py-8 space-y-6">
      <div className="flex items-center justify-between pb-2 border-b border-gray-200">
        <div>
          <h1 className="text-[28px] font-bold text-gray-900 tracking-tight">Unités de mesure</h1>
          <p className="text-sm text-ios-gray">Référentiel des codes unités utilisés dans l'inventaire</p>
        </div>
      </div>

      <iOSCard>
        <div className="mb-4 relative">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input 
            type="text" 
            placeholder="Rechercher par code ou libellé..." 
            className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#cc0000]/20 focus:border-[#cc0000] transition-shadow"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="overflow-x-auto rounded-xl border border-gray-100">
          <table className="w-full text-left text-sm text-gray-700">
            <thead className="bg-gray-50 border-b border-gray-100 text-gray-500 font-semibold uppercase text-[11px] tracking-wider">
              <tr>
                <th className="px-6 py-4 w-1/4">Code Unité</th>
                <th className="px-6 py-4">Libellé / Signification</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {filtered.length > 0 ? filtered.map((unit) => (
                <tr key={unit.code} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-6 py-3.5 font-bold text-[#cc0000]">{unit.code}</td>
                  <td className="px-6 py-3.5 text-gray-800 font-medium">{unit.label}</td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={2} className="px-6 py-12 text-center text-gray-400">
                    Aucune unité trouvée.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </iOSCard>
    </div>
  )
}
