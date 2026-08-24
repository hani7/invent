import React, { useState, useEffect } from 'react';
import * as XLSX from 'xlsx';
import { TableVirtuoso } from 'react-virtuoso';
import api from '../api/axios';
import { Plus, Search, Check, X, Box, Camera, Edit2 } from 'lucide-react';
import { Html5QrcodeScanner } from 'html5-qrcode';

export function TeamMyWorkPage({ onScanSuccess, sheetData }) {
  const [myItems, setMyItems] = useState([]);
  const [search, setSearch] = useState('');
  
  // Scanner Modal State
  const [showScanner, setShowScanner] = useState(false);
  const [scanPn, setScanPn] = useState('');
  const [scannedItem, setScannedItem] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  
  // Form State
  const [formData, setFormData] = useState({ quantity: '', position: '', unit: 'EA', id: null });
  const [units, setUnits] = useState([]);

  useEffect(() => {
    fetchChoices();
    const stored = localStorage.getItem('my_work_' + localStorage.getItem('team_username'));
    if (stored) {
      setMyItems(JSON.parse(stored));
    }
  }, []);

  const saveMyItems = (items) => {
    setMyItems(items);
    localStorage.setItem('my_work_' + localStorage.getItem('team_username'), JSON.stringify(items));
  };

  const fetchChoices = async () => {
    try {
      const res = await api.get('/stock/choices/');
      setUnits(res.data.units || []);
    } catch (e) { console.error(e); }
  };

  const filteredMyItems = myItems.filter(item => 
    String(item.pn).toLowerCase().includes(search.toLowerCase()) || 
    String(item.designation).toLowerCase().includes(search.toLowerCase())
  );

  useEffect(() => {
    let scanner = null;
    if (showScanner && !scannedItem) {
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
            executeSearch(decodedText);
          },
          (err) => {} // ignore
        );
      }, 10);
    }
    return () => {
      if (scanner) scanner.clear().catch(e => console.error(e));
    };
  }, [showScanner, scannedItem]);

  const executeSearch = (pn) => {
    if (!pn) return;
    if (!sheetData || sheetData.length === 0) {
      alert("Veuillez patienter, la base de données est en cours de chargement...");
      return;
    }
    const found = sheetData.find(row => Object.values(row).some(v => String(v).toLowerCase() === pn.toLowerCase()));
    
    if (found) {
      const keys = Object.keys(found);
      const desigKey = keys.find(k => k.toLowerCase().includes('desig') || k.toLowerCase().includes('desc')) || keys[1];
      
      setScannedItem({
        designation: found[desigKey],
        pn: pn.toUpperCase()
      });
      setFormData({ quantity: '', position: '', unit: 'EA', id: Date.now() });
      setIsEditing(false);
    } else {
      alert("Part Number introuvable : " + pn);
      setScanPn('');
    }
  };

  const handleEditClick = (item) => {
    setScannedItem({ designation: item.designation, pn: item.pn });
    setFormData({ quantity: item.quantity, position: item.position, unit: item.unit, id: item.id });
    setIsEditing(true);
    setShowScanner(true);
  };

  const handleSaveScan = async (e) => {
    e.preventDefault();
    if (!scannedItem) return;
    
    let updatedItems = [...myItems];
    if (isEditing) {
      updatedItems = updatedItems.map(item => item.id === formData.id ? { ...item, quantity: formData.quantity, position: formData.position, unit: formData.unit } : item);
    } else {
      updatedItems.unshift({
        id: formData.id,
        pn: scannedItem.pn,
        designation: scannedItem.designation,
        quantity: formData.quantity,
        position: formData.position,
        unit: formData.unit,
        timestamp: new Date().toISOString()
      });
      try {
        await api.post('/users/log_action/', { action: 'SCAN' });
        if (onScanSuccess) onScanSuccess();
      } catch (err) {}
    }
    
    saveMyItems(updatedItems);
    closeModal();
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
            {filteredMyItems.map(item => (
              <div key={item.id} onClick={() => handleEditClick(item)} className="bg-white border border-gray-100 p-4 rounded-2xl shadow-sm hover:shadow-md cursor-pointer transition-all group">
                <div className="flex justify-between items-start mb-2">
                  <span className="font-black text-lg text-gray-900">{item.pn}</span>
                  <span className="text-xs font-bold text-gray-400 bg-gray-100 px-2 py-1 rounded-md">{new Date(item.timestamp).toLocaleTimeString()}</span>
                </div>
                <p className="text-sm font-medium text-gray-600 mb-3">{item.designation}</p>
                <div className="flex gap-2">
                  <span className="text-xs font-bold text-[#e3000f] bg-red-50 px-2 py-1 rounded-md border border-red-100">QTÉ: {item.quantity}</span>
                  <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded-md border border-blue-100">POS: {item.position}</span>
                  <span className="text-xs font-bold text-gray-600 bg-gray-100 px-2 py-1 rounded-md border border-gray-200">{item.unit}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center opacity-50">
            <Box size={48} className="mb-4 text-gray-400" />
            <p className="text-gray-500 font-bold">Aucun article scanné.</p>
            <p className="text-sm text-gray-400 mt-1">Appuyez sur le bouton + pour commencer.</p>
          </div>
        )}
      </div>

      <button 
        onClick={() => setShowScanner(true)}
        className="absolute bottom-6 right-6 w-14 h-14 bg-[#e3000f] text-white rounded-full flex items-center justify-center shadow-lg shadow-red-500/40 hover:scale-105 active:scale-95 transition-all z-30"
      >
        <Plus size={28} />
      </button>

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
                  <p className="font-black text-blue-900 text-lg uppercase">{scannedItem.pn}</p>
                  <p className="text-sm font-medium text-blue-700 leading-tight mt-1">{scannedItem.designation}</p>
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

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-wider pl-1">Position / Localisation</label>
                  <input 
                    type="text" required
                    value={formData.position} onChange={e => setFormData({...formData, position: e.target.value})}
                    placeholder="Ex: RACK-A12"
                    className="w-full bg-gray-50 border-2 border-gray-100 rounded-xl py-2.5 px-3 font-bold text-gray-900 uppercase focus:outline-none focus:border-[#e3000f]"
                  />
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
