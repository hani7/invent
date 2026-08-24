import React, { useState } from 'react';
import { TableVirtuoso } from 'react-virtuoso';
import { Search, FileSpreadsheet } from 'lucide-react';

export function TeamSituationPage({ sheetData, columns }) {
  const [search, setSearch] = useState('');

  const filteredData = (sheetData || []).filter(row => 
    Object.values(row).some(val => 
      String(val).toLowerCase().includes(search.toLowerCase())
    )
  );

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden relative">
      <div className="p-4 border-b border-gray-100 bg-gray-50 flex items-center justify-between z-10">
        <h2 className="text-lg font-black text-gray-900 tracking-tight">Situation Magasin</h2>
        <div className="relative w-48">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input 
            type="text" 
            placeholder="Rechercher..." 
            className="w-full pl-9 pr-3 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#e3000f] transition-colors shadow-sm"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="flex-1 relative">
        {!sheetData ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
             <FileSpreadsheet size={48} className="text-gray-300 mb-3 animate-pulse" />
             <p className="text-gray-600 font-bold text-lg">Chargement des données...</p>
          </div>
        ) : (
          <TableVirtuoso
            data={filteredData}
            components={{
              Table: (props) => <table {...props} className="w-full text-left border-collapse whitespace-nowrap" />,
              TableRow: (props) => <tr {...props} className="hover:bg-gray-50/80 border-b border-gray-50 transition-colors group" />
            }}
            fixedHeaderContent={() => (
              <tr className="bg-gray-100/90 backdrop-blur-sm border-b border-gray-200 shadow-sm z-20">
                <th className="px-4 py-3 w-10 text-center text-[10px] font-bold text-gray-400 uppercase">N°</th>
                {columns.map(col => (
                  <th key={col} className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-gray-500">
                    {col}
                  </th>
                ))}
              </tr>
            )}
            itemContent={(idx, row) => (
              <>
                <td className="px-4 py-3 text-center text-[11px] font-bold text-gray-400 bg-gray-50/30">{idx + 1}</td>
                {columns.map(col => (
                  <td key={col} className="px-4 py-3 text-[12px] font-medium text-gray-700 truncate max-w-[150px]">
                    {row[col]}
                  </td>
                ))}
              </>
            )}
          />
        )}
      </div>
    </div>
  );
}
