import React, { useState, useEffect, useRef, useMemo } from 'react';
import { TableVirtuoso } from 'react-virtuoso';
import { Search, FileSpreadsheet, Camera, X, ScanLine, RefreshCw, LayoutGrid, Printer } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { scanBarcodeNative } from '../hooks/useNativeScanner';
import api from '../api/axios';
import JsBarcode from 'jsbarcode';
import PullToRefresh from 'react-simple-pull-to-refresh';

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

export function TeamSituationPage() {
  const [search, setSearch]           = useState('');
  const [activeTab, setActiveTab]     = useState('TOUS'); // Default to TOUS (All)
  const [showScanner, setShowScanner] = useState(false);
  const [scanResult, setScanResult]   = useState('');
  const [ticketToPrint, setTicketToPrint] = useState(null);
  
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

  // Close overlays with ESC
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        if (ticketToPrint) setTicketToPrint(null);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [ticketToPrint]);

  const handlePrint = async (item) => {
    try {
      const token = localStorage.getItem('access_token');
      await api.post('/users/log_action/', { action: 'PRINT', item_id: item.id }, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    } catch (e) { console.error('Print log error', e); }
    
    setTicketToPrint(item);
  };

  const handleLaunchPrint = (item) => {
    // Generate barcode SVG inline using JsBarcode
    const makeBarcodesvg = (value) => {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      try { JsBarcode(svg, value || 'N/A', { format: 'CODE128', lineColor: '#000', background: 'transparent', width: 1.8, height: 26, displayValue: false, margin: 0 }); }
      catch (e) { /* invalid chars */ }
      return svg.outerHTML;
    };

    const pn   = item.part_number   || 'N/A';
    const sn   = item.serial_number || item.batch_number || 'N/A';
    const desc = item.description   || '';
    const mag  = item.store         || '—';
    const pos  = item.location      || '—';
    const owner = item.owner || item.store || '—';

    const html = `<!DOCTYPE html><html><head><meta charset="UTF-8">
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        @page { size: 102mm 65mm; margin: 0; }
        body { width: 102mm; height: 65mm; font-family: Arial, Helvetica, sans-serif; font-weight: 900; color: #000; background: white; display: flex; flex-direction: column; padding: 2mm 3mm 0 3mm; overflow: hidden; }
        .top { flex: 1; display: flex; gap: 2mm; min-height: 0; }
        .barcodes { flex: 0 0 60%; display: flex; flex-direction: column; gap: 1.5mm; justify-content: center; padding-left: 35px; }
        .bc-wrap { display: flex; flex-direction: column; align-items: center; }
        .bc-val { font-size: 8.5pt; font-weight: 800; letter-spacing: 0.5px; margin-top: 1px; text-align: center; }
        .logo-wrap { flex: 0 0 40%; display: flex; align-items: flex-start; justify-content: flex-end; padding-top: 1mm; padding-right: 2mm; }
        .logo-wrap img { height: 12mm; width: auto; object-fit: contain; filter: brightness(0); }
        .desc-box { border: 2px solid #000; border-radius: 5mm; padding: 1.5mm 3mm; display: flex; flex-direction: column; justify-content: space-between; min-height: 13mm; margin-left: 20px; }
        .desc-name { font-weight: 900; font-size: 12pt; line-height: 1.2; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
        .desc-meta { display: flex; justify-content: space-between; font-weight: 900; font-size: 11pt; }
        .spacer { height: 35px; flex-shrink: 0; }
        svg { display: block; max-width: 100%; }
      </style>
    </head><body>
      <div class="top">
        <div class="barcodes">
          <div class="bc-wrap">${makeBarcodesvg(pn)}<span class="bc-val">${pn}</span></div>
          <div class="bc-wrap">${makeBarcodesvg(sn)}<span class="bc-val">${sn}</span></div>
        </div>
        <div class="logo-wrap"><img src="/air.png" alt="Air Algerie"></div>
      </div>
      <div class="desc-box">
        <div class="desc-name">${desc}</div>
        <div class="desc-meta">
          <span>${owner}</span>
          <span>Mag : ${mag}</span>
          <span>Pos : ${pos}</span>
        </div>
      </div>
      <div class="spacer"></div>
    </body></html>`;

    const win = window.open('', '_blank', 'width=400,height=300');
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => { win.print(); win.close(); }, 600);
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
      <div className="bg-white border-b border-gray-100 p-3 relative z-10 flex flex-col gap-3">
        <h2 className="text-sm font-black text-gray-900 uppercase tracking-tight">Situation Magasin</h2>
        <div className="flex items-center gap-3">
          <button
            onClick={handleScanButton}
            className="p-3 bg-[#e3000f] text-white rounded-xl shadow-md hover:bg-red-700 active:scale-95 transition-all"
          >
            <Camera size={20} />
          </button>
          <div className="relative flex-1">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Rechercher (PN, SN, Desc...)"
              className="w-full pl-10 pr-4 py-3 bg-white border-2 border-gray-200 rounded-2xl text-sm font-bold focus:outline-none focus:border-[#e3000f] shadow-sm transition-colors"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button
            onClick={() => loadFromApi(1, false)}
            className="p-3 bg-gray-100 rounded-xl text-gray-600 hover:bg-gray-200 active:scale-95 transition-all"
          >
            <RefreshCw size={20} />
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
                      <th key={col} className="px-3 py-3 text-left text-[11px] font-black text-gray-400 uppercase tracking-wider sticky top-0 bg-gray-50">
                        {col.replace(/_/g, ' ')}
                      </th>
                    ))}
                    <th className="px-3 py-3 text-center text-[11px] font-black text-gray-400 uppercase tracking-wider sticky top-0 bg-gray-50">
                      Action
                    </th>
                  </tr>
                )}
                itemContent={(index, item) => (
                  <>
                    {apiCols.map(col => (
                      <td key={col} className={`px-3 py-4 text-xs border-b border-gray-100 ${col === 'part_number' ? 'font-black text-[#e3000f]' : 'text-gray-700 font-medium'}`}>
                        {item[col] !== null ? String(item[col]) : ''}
                      </td>
                    ))}
                    <td className="px-3 py-4 border-b border-gray-100 text-center">
                      <button 
                        onClick={() => handlePrint(item)}
                        className="p-2.5 bg-red-50 text-[#e3000f] rounded-xl hover:bg-red-100 transition-colors shadow-sm"
                        title="Imprimer le ticket"
                      >
                        <Printer size={18} />
                      </button>
                    </td>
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
      
      {/* ─── PRINT OVERLAY ─── */}
      {ticketToPrint && (
        <>
          <style>{`
            @media print {
              /* 1. Hide EVERYTHING using visibility (maintains layout) */
              * { visibility: hidden !important; }
              
              /* 2. Show ONLY the ticket and all its children */
              .print-ticket, .print-ticket * { visibility: visible !important; }
              
              /* 3. Position ticket at exact top-left corner of page */
              .print-ticket {
                position: fixed !important;
                top: 0 !important;
                left: 0 !important;
                width: 102mm !important;
                height: 65mm !important;
                border: 2px solid #000 !important;
                background: white !important;
                display: flex !important;
                flex-direction: column !important;
                overflow: hidden !important;
              }
              
              /* 4. Page size */
              @page { size: 102mm 65mm; margin: 0; }
            }
          `}</style>
          
          <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm print-wrapper">
            <div className="bg-white rounded-2xl w-[90%] max-w-2xl flex flex-col overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200 print-modal">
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
                  <button onClick={() => { handleLaunchPrint(ticketToPrint); setTicketToPrint(null); }} className="px-4 py-2 bg-gray-900 hover:bg-black rounded-lg text-sm font-bold text-white transition-colors flex items-center gap-2 shadow-md">
                    <Printer size={16} /> Lancer l'impression
                  </button>
                </div>
              </div>
              
              <div className="flex-1 overflow-y-auto bg-gray-50 p-8 flex justify-center no-print-bg">
                {/* ── TICKET LAYOUT — exact PDF structure ── */}
                <div
                  id="print-section"
                  className="print-ticket"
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
  );
}
