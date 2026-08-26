import React, { useState, useEffect } from 'react';
import * as XLSX from 'xlsx';
import { TableVirtuoso } from 'react-virtuoso';
import api from '../api/axios';
import { Plus, Search, Check, X, Box, Camera, Edit2 } from 'lucide-react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { Capacitor } from '@capacitor/core';
import { scanBarcodeNative } from '../hooks/useNativeScanner';

export function TeamMyWorkPage({ onScanSuccess }) {
  const [myItems, setMyItems] = useState([]);
  const [search, setSearch] = useState('');
  
  // Scanner Modal State
  const [showScanner, setShowScanner] = useState(false);
  const [scanPn, setScanPn] = useState('');
  const [scannedItem, setScannedItem] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  
  // Form State
  const [formData, setFormData] = useState({ quantity: '', position: '', unit: 'EA', condition: 'NEW', id: null });
  const [units, setUnits] = useState([]);
  const [detailsItem, setDetailsItem] = useState(null);

  // Store Picker State
  const [showStorePicker, setShowStorePicker] = useState(false);
  const [selectedTargetStore, setSelectedTargetStore] = useState('');

  useEffect(() => {
    fetchChoices();
    const tm = localStorage.getItem('team_username');
    if (tm) {
      const stored = localStorage.getItem('my_work_' + tm);
      if (stored) setMyItems(JSON.parse(stored));
    }
  }, []);

  const saveMyItems = (items) => {
    setMyItems(items);
    localStorage.setItem('my_work_' + localStorage.getItem('team_username'), JSON.stringify(items));
  };

  const fetchChoices = async () => {
    try {
      const res = await api.get('/inventory/choices/');
      setUnits(res.data.units || []);
    } catch (e) { console.error(e); }
  };

  const filteredMyItems = myItems.filter(item => 
    String(item.pn).toLowerCase().includes(search.toLowerCase()) || 
    String(item.designation).toLowerCase().includes(search.toLowerCase())
  );

  /* ── Native scan handler ─────────────────────────────── */
  const handleOpenScanner = async (targetStore = selectedTargetStore) => {
    if (Capacitor.isNativePlatform()) {
      const { BarcodeScanner } = require('@capacitor-mlkit/barcode-scanning');
      const { camera } = await BarcodeScanner.requestPermissions();
      if (camera !== 'granted' && camera !== 'limited') {
        alert('Permission caméra refusée.');
        return;
      }

      // Hide React UI and make background transparent
      document.getElementById('root').style.display = 'none';
      document.body.style.background = 'transparent';

      // Create a native-looking close button
      const closeBtn = document.createElement('button');
      closeBtn.innerHTML = 'Fermer la caméra';
      closeBtn.style.position = 'fixed';
      closeBtn.style.bottom = '40px';
      closeBtn.style.left = '50%';
      closeBtn.style.transform = 'translateX(-50%)';
      closeBtn.style.padding = '14px 28px';
      closeBtn.style.background = 'rgba(255,255,255,0.9)';
      closeBtn.style.color = '#e3000f';
      closeBtn.style.fontWeight = 'bold';
      closeBtn.style.borderRadius = '30px';
      closeBtn.style.border = 'none';
      closeBtn.style.zIndex = '999999';
      closeBtn.style.boxShadow = '0 4px 15px rgba(0,0,0,0.2)';
      document.body.appendChild(closeBtn);

      // Create a targeting box overlay
      const targetBox = document.createElement('div');
      targetBox.style.position = 'fixed';
      targetBox.style.top = '50%';
      targetBox.style.left = '50%';
      targetBox.style.transform = 'translate(-50%, -50%)';
      targetBox.style.width = '280px';
      targetBox.style.height = '180px';
      targetBox.style.border = '3px solid rgba(255,255,255,0.8)';
      targetBox.style.borderRadius = '20px';
      targetBox.style.zIndex = '999998';
      document.body.appendChild(targetBox);

      const titleTxt = document.createElement('div');
      titleTxt.innerText = "Pointez les 2 codes-barres";
      titleTxt.style.position = 'fixed';
      titleTxt.style.top = '120px';
      titleTxt.style.width = '100%';
      titleTxt.style.textAlign = 'center';
      titleTxt.style.color = 'white';
      titleTxt.style.fontWeight = 'bold';
      titleTxt.style.fontSize = '18px';
      titleTxt.style.zIndex = '999998';
      document.body.appendChild(titleTxt);

      let accumulated = new Set();
      let timeoutId = null;
      let listener = null;
      let isStopping = false;

      const stop = async () => {
        if (isStopping) return;
        isStopping = true;
        
        if (timeoutId) clearTimeout(timeoutId);
        if (listener) await listener.remove();
        
        await BarcodeScanner.stopScan().catch(e => console.error(e));
        
        if (document.body.contains(closeBtn)) document.body.removeChild(closeBtn);
        if (document.body.contains(targetBox)) document.body.removeChild(targetBox);
        if (document.body.contains(titleTxt)) document.body.removeChild(titleTxt);
        
        document.body.style.background = '';
        document.getElementById('root').style.display = 'block';
        
        const arr = Array.from(accumulated);
        if (arr.length > 0) {
          // Pass the selected store explicitly so we don't rely on state snapshot if it's stale
          executeSearch(arr, targetStore);
          setShowScanner(true);
        }
      };

      closeBtn.onclick = stop;

      listener = await BarcodeScanner.addListener('barcodeScanned', async (result) => {
        const code = result.barcode.rawValue;
        if (accumulated.size === 0) {
          // As soon as the first barcode is detected, give it 1.2s to detect the second one.
          timeoutId = setTimeout(() => {
            stop();
          }, 1200);
        }
        accumulated.add(code);
        if (accumulated.size >= 2) {
          stop();
        }
      });

      await BarcodeScanner.startScan({ formats: [] }).catch(e => {
        console.error("startScan error", e);
        stop();
      });

    } else {
      // Web fallback — open Html5QrcodeScanner modal
      setShowScanner(true);
    }
  };

  useEffect(() => {
    let scanner = null;
    if (showScanner && !scannedItem && !Capacitor.isNativePlatform()) {
      setTimeout(() => {
        scanner = new Html5QrcodeScanner(
          "qr-reader",
          { fps: 15, qrbox: { width: 250, height: 250 }, aspectRatio: 1.0 },
          false
        );
        scanner.render(
          (decodedText) => {
            scanner.clear();
            setScanPn(decodedText);
            executeSearch(decodedText, selectedTargetStore);
          },
          (err) => {} // ignore
        );
      }, 10);
    }
    return () => {
      if (scanner) scanner.clear().catch(e => console.error(e));
    };
  }, [showScanner, scannedItem, selectedTargetStore]);

  const executeSearch = async (pnOrArray, storeFilter = '') => {
    if (!pnOrArray) return;
    
    // Normalize to array
    const barcodes = Array.isArray(pnOrArray) ? pnOrArray : [pnOrArray];
    if (barcodes.length === 0) return;

    let targetPn = barcodes[0];
    let targetSn = barcodes.length > 1 ? barcodes.find(b => b !== targetPn) || '' : '';

    // Search API directly since all data is now in DB
    let apiFound = false;
    try {
      const token = localStorage.getItem('access_token');
      for (const b of barcodes) {
        const res = await api.get(`/inventory/?search=${encodeURIComponent(b)}&page_size=5`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        });
        const data = res.data.results || res.data;
        if (data.length > 0) {
          
          let item = data.find(r => String(r.store || '').toUpperCase() === (storeFilter || '').toUpperCase());
          if (!item && storeFilter) {
             const otherStores = [...new Set(data.map(r => r.store || 'INCONNU'))];
             alert(`Erreur: Cet article n'appartient pas au magasin ${storeFilter.toUpperCase()}.\nTrouvé dans l'API pour : ${otherStores.join(', ')}`);
             setScanPn('');
             return;
          }
          item = item || data[0];
          
          if (String(item.part_number).toLowerCase() === String(b).toLowerCase()) {
             targetPn = b;
             targetSn = barcodes.find(x => x !== b) || item.serial_number || '';
          } else if (String(item.serial_number).toLowerCase() === String(b).toLowerCase() || String(item.batch_number).toLowerCase() === String(b).toLowerCase()) {
             targetSn = b;
             targetPn = item.part_number;
          } else {
             targetPn = item.part_number;
             targetSn = barcodes.find(x => x !== b) || item.serial_number || '';
          }
          
          apiFound = true;
          setScannedItem({
            designation: item.description || item.designation || targetPn,
            pn: String(targetPn).toUpperCase(),
            store: item.store || 'Inconnu',
            excel_location: item.location || '',
            excel_quantity: item.quantity || 0
          });
          setFormData({ quantity: '', position: item.location || '', sn: targetSn, unit: item.measure_unit || 'EA', condition: item.condition || 'NEW', id: Date.now() });
          setIsEditing(false);
          break;
        }
      }
    } catch (e) {
      console.error("API Search failed", e);
    }

    if (!apiFound) {
      alert("Part Number introuvable pour les scans : " + barcodes.join(', '));
      setScanPn('');
    }
  };

  const handleEditClick = (item) => {
    setScannedItem({ 
      designation: item.designation, 
      pn: item.pn,
      store: item.store,
      excel_location: item.excel_location,
      excel_quantity: item.excel_quantity
    });
    setFormData({ quantity: item.quantity, position: item.position, sn: item.sn, unit: item.unit, condition: item.condition, id: item.id });
    setIsEditing(true);
    setShowScanner(true);
  };

  const handleSaveScan = async (e) => {
    e.preventDefault();
    if (!scannedItem) return;
    
    let updatedItems = [...myItems];
    if (isEditing) {
      updatedItems = updatedItems.map(item => item.id === formData.id ? { ...item, quantity: formData.quantity, position: formData.position, sn: formData.sn, unit: formData.unit, condition: formData.condition } : item);
      try {
        const token = localStorage.getItem('access_token');
        await api.post('/inventory/count_by_pn/', {
          part_number: scannedItem.pn,
          serial_number: formData.sn,
          designation: scannedItem.designation,
          store: scannedItem.store,
          quantity: formData.quantity,
          position: formData.position,
          condition: formData.condition,
          measure_unit: formData.unit,
          is_edit: true
        }, {
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        });
      } catch (err) {
        console.error("Failed to update scan on server", err);
      }
    } else {
      updatedItems.unshift({
        id: formData.id,
        pn: scannedItem.pn,
        designation: scannedItem.designation,
        store: scannedItem.store || 'Inconnu',
        excel_location: scannedItem.excel_location || '',
        excel_quantity: scannedItem.excel_quantity || 0,
        sn: formData.sn,
        quantity: formData.quantity,
        position: formData.position,
        unit: formData.unit,
        condition: formData.condition,
        timestamp: new Date().toISOString()
      });
      try {
        await api.post('/users/log_action/', { action: 'SCAN' });
        // Enregistrer le comptage dans le backend (C1/C2/C3)
        const token = localStorage.getItem('access_token');
        await api.post('/inventory/count_by_pn/', {
          part_number: scannedItem.pn,
          serial_number: formData.sn,
          designation: scannedItem.designation,
          store: scannedItem.store,
          quantity: formData.quantity,
          position: formData.position,
          condition: formData.condition,
          measure_unit: formData.unit
        }, { headers: token ? { Authorization: `Bearer ${token}` } : {} });

        if (onScanSuccess) onScanSuccess();
      } catch (err) {
        console.error("Count API Error:", err);
      }
    }
    
    saveMyItems(updatedItems);
    closeModal();
    if (detailsItem) setDetailsItem(null);
  };


  const closeModal = () => {
    setShowScanner(false);
    setScannedItem(null);
    setScanPn('');
    setIsEditing(false);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden relative">
      <div className="p-4 border-b border-gray-100 bg-gray-50 flex items-center justify-between z-10">
        <h2 className="text-lg font-black text-gray-900 tracking-tight">Mon Travail (Scans)</h2>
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

      <div className="flex-1 overflow-y-auto p-4 bg-gray-50/50">
        {filteredMyItems.length > 0 ? (
          <div className="flex flex-col gap-3">
            {filteredMyItems.map(item => {
              const dt = new Date(item.timestamp);
              const dateStr = `${dt.getDate().toString().padStart(2,'0')}/${(dt.getMonth()+1).toString().padStart(2,'0')}`;
              const timeStr = dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
              return (
                <div key={item.id} onClick={() => setDetailsItem(item)} className="bg-white border border-gray-100 p-4 rounded-2xl shadow-sm hover:shadow-md cursor-pointer transition-all group">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex flex-col">
                      <span className="font-black text-lg text-gray-900">{item.pn}</span>
                      {item.sn && <span className="font-bold text-sm text-gray-500 uppercase mt-0.5">SN: {item.sn}</span>}
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="text-[10px] font-bold text-gray-500 tracking-wider">
                        {item.store || 'Magasin'} • {dateStr}
                      </span>
                      <span className="text-xs font-bold text-gray-500 bg-gray-100 px-2 py-1 rounded-md">{timeStr}</span>
                    </div>
                  </div>
                  <p className="text-sm font-medium text-gray-600 mb-3">{item.designation}</p>
                  <div className="flex gap-2">
                    <span className="text-xs font-bold text-[#e3000f] bg-red-50 px-2 py-1 rounded-md border border-red-100">QTÉ: {item.quantity}</span>
                    <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded-md border border-blue-100">LOC: {item.position}</span>
                    <span className="text-xs font-bold text-gray-600 bg-gray-100 px-2 py-1 rounded-md border border-gray-200">{item.unit}</span>
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center opacity-50">
            <Box size={48} className="mb-4 text-gray-400" />
            <p className="text-gray-500 font-bold">Aucun article scanné.</p>
            <p className="text-sm text-gray-400 mt-1">Appuyez sur le bouton + pour commencer.</p>
          </div>
        )}
      </div>

      {/* Details Popup */}
      {detailsItem && !showScanner && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl animate-in zoom-in-95 duration-75">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-black text-gray-900 flex items-center gap-2 tracking-tight">Détails Article</h3>
              <button onClick={() => setDetailsItem(null)} className="p-2 bg-gray-100 text-gray-500 rounded-full hover:bg-gray-200">
                <X size={16} />
              </button>
            </div>
            
            <div className="space-y-4">
              <div className="bg-blue-50 border border-blue-100 p-4 rounded-2xl">
                <p className="text-xs font-bold text-blue-400 uppercase tracking-wider mb-1">Part Number</p>
                <p className="font-black text-blue-900 text-lg uppercase break-all">{detailsItem.pn}</p>
                <p className="text-sm font-medium text-blue-700 leading-tight mt-1">{detailsItem.designation}</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                  <p className="text-xs font-bold text-gray-400 uppercase">Magasin</p>
                  <p className="font-bold text-gray-900 mt-0.5">{detailsItem.store || '-'}</p>
                </div>
                <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                  <p className="text-xs font-bold text-gray-400 uppercase">Serial Number</p>
                  <p className="font-bold text-gray-900 mt-0.5 break-all">{detailsItem.sn || '-'}</p>
                </div>
              </div>
              
              <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                <div className="flex justify-between">
                  <div>
                    <p className="text-xs font-bold text-gray-400 uppercase">Location</p>
                    <p className="font-bold text-blue-600 mt-0.5">{detailsItem.position || '-'}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-bold text-gray-400 uppercase">État</p>
                    <p className="font-bold text-gray-900 mt-0.5">{detailsItem.condition || 'NEW'}</p>
                  </div>
                </div>
              </div>

              {/* Quantités et Écart */}
              <div className="bg-red-50 p-4 rounded-xl border border-red-100">
                <div className="flex justify-between items-end mb-2">
                  <div>
                    <p className="text-xs font-bold text-red-400 uppercase">Qté Excel</p>
                    <p className="font-black text-red-900 text-xl">{detailsItem.excel_quantity || 0}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-bold text-green-500 uppercase">Qté Scannée</p>
                    <p className="font-black text-green-700 text-xl">{detailsItem.quantity || 0}</p>
                  </div>
                </div>
                
                {/* Ecart calculation */}
                {(() => {
                  const ex = parseFloat(detailsItem.excel_quantity) || 0;
                  const sc = parseFloat(detailsItem.quantity) || 0;
                  const ecart = sc - ex;
                  const isEcart = ecart !== 0;
                  return (
                    <div className={`mt-3 pt-3 border-t ${isEcart ? 'border-red-200' : 'border-green-200'} flex justify-between items-center`}>
                      <span className="text-sm font-bold text-gray-700">Écart (Différence)</span>
                      <span className={`text-lg font-black ${isEcart ? 'text-red-600' : 'text-green-600'}`}>
                        {ecart > 0 ? `+${ecart}` : ecart}
                      </span>
                    </div>
                  );
                })()}
              </div>
              
              <button 
                onClick={() => handleEditClick(detailsItem)} 
                className="w-full mt-2 bg-gray-900 text-white rounded-xl py-3.5 font-bold hover:bg-black transition-colors flex items-center justify-center gap-2 shadow-lg"
              >
                <Edit2 size={18} /> Modifier le scan
              </button>
            </div>
          </div>
        </div>
      )}

      <button 
        onClick={() => setShowStorePicker(true)}
        className="absolute bottom-6 right-6 w-14 h-14 bg-[#e3000f] text-white rounded-full flex items-center justify-center shadow-lg shadow-red-500/40 hover:scale-105 active:scale-95 transition-all z-30"
      >
        <Plus size={28} />
      </button>

      {/* Store Picker Modal */}
      {showStorePicker && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl animate-in zoom-in-95 duration-75">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-black text-gray-900 flex items-center gap-2 uppercase tracking-tight">
                Choisir le Magasin
              </h3>
              <button onClick={() => setShowStorePicker(false)} className="p-2 bg-gray-100 text-gray-500 rounded-full hover:bg-gray-200">
                <X size={16} />
              </button>
            </div>
            
            <p className="text-sm text-gray-500 mb-4 font-medium">
              Veuillez choisir le magasin cible avant de scanner l'article :
            </p>

            <div className="grid grid-cols-2 gap-3">
              {['BO1', 'CO1', 'EO1', 'TO1'].map(store => (
                <button
                  key={store}
                  onClick={() => {
                    setSelectedTargetStore(store);
                    setShowStorePicker(false);
                    // Open the scanner right after picking the store and pass the store explicitly!
                    setTimeout(() => handleOpenScanner(store), 50);
                  }}
                  className="bg-gray-50 border-2 border-gray-100 text-gray-800 font-black py-4 rounded-2xl text-xl hover:bg-blue-50 hover:border-blue-200 hover:text-blue-700 transition-colors active:scale-95"
                >
                  {store}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {showScanner && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl animate-in zoom-in-95 duration-75">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-black text-gray-900 flex items-center gap-2 uppercase tracking-tight">
                {isEditing ? <Edit2 size={20} className="text-[#e3000f]" /> : <Box size={20} className="text-[#e3000f]" />}
                {isEditing ? 'Modifier' : 'Nouveau Scan'}
              </h3>
              <button onClick={closeModal} className="p-2 bg-gray-100 text-gray-500 rounded-full hover:bg-gray-200">
                <X size={16} />
              </button>
            </div>

            {!scannedItem ? (
              <div className="space-y-4">
                <div id="qr-reader" className="w-full overflow-hidden rounded-2xl border-2 border-gray-100 bg-black min-h-[250px]"></div>
                <p className="text-center text-sm font-bold text-gray-500 flex items-center justify-center gap-2">
                  <Camera size={16} /> Pointez vers le code
                </p>
              </div>
            ) : (
              <form onSubmit={handleSaveScan} className="space-y-4 animate-in fade-in slide-in-from-right-4">
                <div className="bg-blue-50 border border-blue-100 p-4 rounded-2xl mb-4">
                  <p className="text-xs font-bold text-blue-400 uppercase tracking-wider mb-1">Article identifié</p>
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-black text-blue-900 text-lg uppercase">PN: {scannedItem.pn}</p>
                      {formData.sn && <p className="font-bold text-blue-800 text-md uppercase mt-1">SN: {formData.sn}</p>}
                    </div>
                    {scannedItem.store && (
                      <span className="bg-blue-200 text-blue-800 text-[10px] font-black px-2 py-1 rounded-md uppercase">
                        Magasin: {scannedItem.store}
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-medium text-blue-700 leading-tight mt-2">{scannedItem.designation}</p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-400 uppercase tracking-wider pl-1">Quantité</label>
                    <input 
                      type="number" step="any" required
                      value={formData.quantity} onChange={e => setFormData({...formData, quantity: e.target.value})}
                      className="w-full bg-gray-50 border-2 border-gray-100 rounded-xl py-2.5 px-3 font-bold text-gray-900 focus:outline-none focus:border-[#e3000f]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-400 uppercase tracking-wider pl-1">Unité</label>
                    <select 
                      value={formData.unit} onChange={e => setFormData({...formData, unit: e.target.value})}
                      className="w-full bg-gray-50 border-2 border-gray-100 rounded-xl py-2.5 px-3 font-bold text-gray-900 focus:outline-none focus:border-[#e3000f]"
                    >
                      {units.map(u => <option key={u.value} value={u.value}>{u.label}</option>)}
                      {units.length === 0 && <option value="EA">Each</option>}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-400 uppercase tracking-wider pl-1">Location</label>
                    <input 
                      type="text" required
                      value={formData.position} onChange={e => setFormData({...formData, position: e.target.value})}
                      placeholder="Ex: RACK-A12"
                      className="w-full bg-gray-50 border-2 border-gray-100 rounded-xl py-2.5 px-3 font-bold text-gray-900 uppercase focus:outline-none focus:border-[#e3000f]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-gray-400 uppercase tracking-wider pl-1">Serial Number</label>
                    <div className="relative">
                      <input 
                        type="text" 
                        value={formData.sn || ''} onChange={e => setFormData({...formData, sn: e.target.value})}
                        placeholder="Optionnel"
                        className="w-full bg-gray-50 border-2 border-gray-100 rounded-xl py-2.5 px-3 pr-10 font-bold text-gray-900 uppercase focus:outline-none focus:border-[#e3000f]"
                      />
                      <button 
                        type="button"
                        onClick={async () => {
                          if (window.Capacitor?.isNativePlatform()) {
                            const result = await scanBarcodeNative();
                            if (result) setFormData(f => ({ ...f, sn: result }));
                          }
                        }}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 bg-gray-200 text-gray-600 rounded-lg hover:bg-gray-300 transition-colors"
                      >
                        <Camera size={16} />
                      </button>
                    </div>
                  </div>
                </div>

                {/* État */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-wider pl-1">État (Condition)</label>
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { value: 'NEW',  label: 'NEW',  color: 'bg-green-50 border-green-300 text-green-700' },
                      { value: 'SERV', label: 'SERV', color: 'bg-blue-50 border-blue-300 text-blue-700' },
                      { value: 'REP',  label: 'REP',  color: 'bg-yellow-50 border-yellow-300 text-yellow-700' },
                      { value: 'SCRAP',label: 'SCRAP',color: 'bg-red-50 border-red-300 text-red-700' },
                    ].map(opt => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setFormData({...formData, condition: opt.value})}
                        className={`py-2 rounded-xl border-2 text-xs font-black transition-all ${
                          formData.condition === opt.value
                            ? opt.color + ' scale-105 shadow-sm'
                            : 'bg-gray-50 border-gray-100 text-gray-400'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <button type="submit" className="w-full mt-2 bg-[#e3000f] text-white rounded-xl py-3.5 font-bold hover:bg-[#c0000c] transition-colors flex items-center justify-center gap-2 shadow-lg shadow-red-500/30">
                  <Check size={18} /> {isEditing ? 'Mettre à jour' : 'Valider le Scan'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
