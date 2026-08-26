import React, { useState, useEffect, useRef, useMemo } from 'react';
import { TableVirtuoso } from 'react-virtuoso';
import { Search, FileSpreadsheet, Camera, X, ScanLine, RefreshCw, LayoutGrid } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { scanBarcodeNative } from '../hooks/useNativeScanner';
import api from '../api/axios';
import PullToRefresh from 'react-simple-pull-to-refresh';

export function TeamSituationPage() {
  const [search, setSearch]           = useState('');
  const [activeTab, setActiveTab]     = useState('TOUS'); // Default to TOUS (All)
  const [showScanner, setShowScanner] = useState(false);
  const [scanResult, setScanResult]   = useState('');
  
  const [items, setItems]             = useState([]);
  const [page, setPage]               = useState(1);
  const [hasMore, setHasMore]         = useState(true);
  const [loading, setLoading]         = useState(true);
  const [error, setError]             = useState('');
  const scannerRef = useRef(null);
  
  const apiCols = [
    'part_number', 'serial_number', 'description',
    'store', 'location', 'quantity', 'unit_price', 'condition'
  ];

  const loadFromApi = (pageNumber = 1, append = false) => {
    setLoading(true);
    setError('');
    
    let url = `/inventory/?page=${pageNumber}&page_size=50`;
    if (search) {
      url += `&search=${encodeURIComponent(search)}`;
    }
    if (activeTab !== 'TOUS') {
      url += `&store=${encodeURIComponent(activeTab)}`;
    }
    
    api.get(url).then(res => {
      const data = res.data.results || [];
      if (append) {
        setItems(prev => [...prev, ...data]);
      } else {
        setItems(data);
      }
      setHasMore(res.data.next !== null);
      setLoading(false);
    }).catch(() => {
      setError('Connexion impossible. Vérifiez le Wi-Fi.');
      setLoading(false);
    });
  };

  useEffect(() => {
    // Reset page and reload when search or tab changes
    setPage(1);
    const timeoutId = setTimeout(() => {
      loadFromApi(1, false);
    }, 300); // debounce search
    return () => clearTimeout(timeoutId);
  }, [search, activeTab]);

  const loadMore = () => {
    if (!loading && hasMore) {
      const nextPage = page + 1;
      setPage(nextPage);
      loadFromApi(nextPage, true);
    }
  };

  /* ── Scanner ─────────────────────────────────────────────────── */
  const handleScanButton = async () => {
    if (Capacitor.isNativePlatform()) {
      const result = await scanBarcodeNative();
      if (result) { setScanResult(result); setSearch(result); }
    } else {
      setShowScanner(true);
    }
  };

  useEffect(() => {
    let scanner = null;
    if (showScanner && !Capacitor.isNativePlatform()) {
      import('html5-qrcode').then(({ Html5QrcodeScanner }) => {
        setTimeout(() => {
          scanner = new Html5QrcodeScanner(
            'situation-qr-reader',
            { fps: 15, qrbox: { width: 260, height: 120 }, aspectRatio: 2.0 },
            false
          );
          scanner.render(
            (text) => {
              scanner.clear();
              setScanResult(text);
              setSearch(text);
              setShowScanner(false);
            },
            () => {}
          );
          scannerRef.current = scanner;
        }, 300);
      });
    }
    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear().catch(() => {});
        scannerRef.current = null;
      }
    };
  }, [showScanner]);

  /* ── Column label mapping ────────────────────────────────────── */
  const COL_LABELS = {
    part_number:   'PART NUMBER',
    serial_number: 'SERIAL/SN',
    batch_number:  'BATCH/LOT',
    description:   'DESCRIPTION',
    repairable:    'RÉPARABLE',
    measure_unit:  'U.M.',
    store:         'MAGASIN',
    location:      'LOCATION',
    location_desc: 'LOC. DESC.',
    quantity:      'QTÉ',
    unit_price:    'PRIX UNIT.',
    condition:     'CONDITION',
    notes:         'NOTES',
  };

  const label = (col) => COL_LABELS[col] || col;

  const cellValue = (row, col) => {
    const v = row[col];
    if (v === true) return '✓';
    if (v === false) return '✗';
    if (v === null || v === undefined || v === '') return '-';
    return String(v);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden relative">

      {/* ── Header ── */}
      <div className="p-4 border-b border-gray-100 bg-gray-50 flex items-center justify-between z-10 gap-2">
        <h2 className="text-base font-black text-gray-900 tracking-tight shrink-0">Situation Magasin</h2>
        <div className="flex items-center gap-2 flex-1 justify-end">
          <div className="relative flex-1 max-w-[200px]">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Rechercher..."
              className="w-full pl-7 pr-3 py-1.5 bg-white border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-[#e3000f] shadow-sm"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button
            onClick={() => loadFromApi(1, false)}
            className="p-1.5 bg-gray-100 rounded-xl text-gray-500 active:scale-95 transition-transform"
          >
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      {/* ── Store Tabs ── */}
      <div className="bg-white border-b border-gray-100 px-3 py-2 overflow-x-auto [&::-webkit-scrollbar]:hidden flex gap-2">
        {['TOUS', 'BO1', 'CO1', 'EO1', 'TO1'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap shrink-0 ${
              activeTab === tab
                ? 'bg-[#e3000f] text-white shadow-md'
                : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* ── Scan badge ── */}
      {scanResult && (
        <div className="px-4 py-1.5 bg-green-50 border-b border-green-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ScanLine size={13} className="text-green-600" />
            <span className="text-xs font-bold text-green-700">Scanné : {scanResult}</span>
          </div>
          <button onClick={() => { setScanResult(''); setSearch(''); }}>
            <X size={13} className="text-green-500" />
          </button>
        </div>
      )}

      {/* ── Scanner Modal (web fallback) ── */}
      {showScanner && (
        <div className="absolute inset-0 bg-black/80 z-50 flex flex-col items-center justify-center p-6">
          <div className="bg-white rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <h3 className="font-black text-gray-900 text-sm">Scanner code barre</h3>
              <button onClick={() => setShowScanner(false)} className="p-1.5 hover:bg-gray-100 rounded-full">
                <X size={18} />
              </button>
            </div>
            <div className="p-4">
              <div id="situation-qr-reader" />
            </div>
          </div>
        </div>
      )}

      {/* ── Table ── */}
      <div className="flex-1 relative">
        {loading && items.length === 0 ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <div className="w-10 h-10 border-4 border-gray-200 border-t-[#e3000f] rounded-full animate-spin mb-3" />
            <p className="text-gray-500 text-sm font-bold">Chargement...</p>
          </div>
        ) : error ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
            <FileSpreadsheet size={40} className="text-red-300 mb-3" />
            <p className="text-red-600 font-bold text-sm mb-4">{error}</p>
            <button onClick={() => loadFromApi(1, false)} className="bg-[#e3000f] text-white px-5 py-2 rounded-xl font-bold text-sm flex items-center gap-2">
              <RefreshCw size={14} /> Réessayer
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
            <Search size={36} className="text-gray-300 mb-3" />
            <p className="text-gray-600 font-bold text-sm">Aucun résultat {search ? `pour "${search}"` : ''}</p>
            {search && <button onClick={() => { setSearch(''); setScanResult(''); }} className="mt-3 text-sm text-[#e3000f] font-bold">Effacer</button>}
          </div>
        ) : (
          <>
            <div className="px-3 py-1.5 bg-blue-50 border-b border-blue-100 text-xs font-bold text-blue-600">
              {items.length} article{items.length > 1 ? 's' : ''} {hasMore ? '(...)' : ''} {search ? ` trouvé${items.length > 1 ? 's' : ''}` : ''}
            </div>
            <PullToRefresh onRefresh={() => new Promise(resolve => { loadFromApi(1, false); setTimeout(resolve, 800); })} pullingContent={<div className="text-center py-4 text-xs font-bold text-gray-500">Tirer pour rafraîchir...</div>} refreshingContent={<div className="text-center py-4 text-xs font-bold text-blue-500">Rafraîchissement...</div>}>
              <TableVirtuoso
                data={items}
                endReached={loadMore}
                fixedHeaderContent={() => (
                  <tr className="bg-white border-b border-gray-200 shadow-[0_2px_5px_rgba(0,0,0,0.02)]">
                    {apiCols.map(col => (
                      <th key={col} className="px-3 py-2 text-left text-[10px] font-black text-gray-400 uppercase tracking-wider sticky top-0 bg-white">
                        {col.replace(/_/g, ' ')}
                      </th>
                    ))}
                  </tr>
                )}
                itemContent={(idx, row) => (
                  <>
                    {apiCols.map(col => (
                      <td key={col} className={`px-3 py-2.5 text-xs text-gray-700 border-b border-gray-50 bg-white whitespace-nowrap ${
                        search && String(row[col]).toLowerCase().includes(search.toLowerCase())
                          ? 'text-[#e3000f] font-bold bg-red-50'
                          : 'text-gray-700'
                      }`}>
                        {col.toLowerCase() === 'part_number' ? (
                           <span className="font-bold text-[#e3000f] bg-red-50 px-2 py-0.5 rounded-md">{row[col] || '-'}</span>
                        ) : col.toLowerCase() === 'store' ? (
                           <span className="font-bold bg-gray-100 px-2 py-0.5 rounded-md text-gray-700">{row[col] || '-'}</span>
                        ) : col.toLowerCase() === 'quantity' ? (
                           <span className="font-black text-gray-900">{row[col] || '0'}</span>
                        ) : (
                          row[col] || '-'
                        )}
                      </td>
                    ))}
                  </>
                )}
                components={{
                  Table: ({ style, ...props }) => <table {...props} className="w-full text-left border-collapse" style={{ ...style, minWidth: 'max-content' }} />,
                  TableBody: React.forwardRef((props, ref) => <tbody {...props} ref={ref} />),
                  TableRow: ({ item, ...props }) => <tr {...props} className="group hover:bg-gray-50/50" />
                }}
              />
            </PullToRefresh>
          </>
        )}
      </div>
    </div>
  );
}
