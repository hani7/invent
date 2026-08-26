// Web Worker: runs XLSX parsing in a separate thread so the UI never freezes.
importScripts('https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js');

self.onmessage = function (e) {
  const { type, buffer, sheetName, sheets } = e.data;

  try {
    if (type === 'PARSE') {
      const wb = XLSX.read(buffer, { type: 'array', cellDates: true });
      const sheetNames = wb.SheetNames;
      
      const ALLOWED_SHEETS = ['BO1', 'CO1', 'EO1', 'TO1'];
      const visibleSheets = sheetNames.filter(name => ALLOWED_SHEETS.includes(name.trim().toUpperCase()));
      const firstAllowed = visibleSheets[0] || sheetNames[0];

      let totalDuplicates = 0;
      const parsedDataBySheet = {};

      // Helper: find the actual column key matching any of the candidate names
      const findColKey = (row, candidates) => {
        if (!row) return null;
        const keys = Object.keys(row);
        for (const c of candidates) {
          const match = keys.find(k => k.trim().toUpperCase() === c.toUpperCase());
          if (match) return match;
        }
        return null;
      };

      // Helper function to process a sheet
      const processSheet = (name) => {
        const rawData = XLSX.utils.sheet_to_json(wb.Sheets[name], { defval: '' });

        // Pass 1: remove fully-identical rows
        const seen = new Set();
        const afterFullDedup = [];
        let duplicatesInSheet = 0;
        for (let i = 0; i < rawData.length; i++) {
          const rowStr = JSON.stringify(rawData[i]);
          if (!seen.has(rowStr)) {
            seen.add(rowStr);
            afterFullDedup.push(rawData[i]);
          } else {
            duplicatesInSheet++;
          }
        }

        // Pass 2: remove rows with same (part_number + non-blank serial_number)
        // Detect the actual column keys from the first row
        const firstRow = afterFullDedup[0] || null;
        const kPN = findColKey(firstRow, ['PART NUMBER', 'REFERENCE', 'PN', 'P/N']);
        const kSN = findColKey(firstRow, ['SERIAL NUMBER', 'SN', 'S/N', 'SERIAL-/BATCH NUMBER', 'SERIAL/BATCH NUMBER']);

        const seenPnSn = new Set();
        const deduplicated = [];
        for (const row of afterFullDedup) {
          const pn = kPN ? String(row[kPN] || '').trim().toUpperCase() : '';
          const sn = kSN ? String(row[kSN] || '').trim().toUpperCase() : '';

          if (pn && sn) {
            const key = `${pn}|${sn}`;
            if (seenPnSn.has(key)) {
              duplicatesInSheet++;
              continue;
            }
            seenPnSn.add(key);
          }
          deduplicated.push(row);
        }

        return { deduplicated, duplicatesInSheet };
      };

      // 1. Process FIRST sheet immediately for fast UI response
      if (firstAllowed) {
        const result = processSheet(firstAllowed);
        parsedDataBySheet[firstAllowed] = result.deduplicated;
        totalDuplicates += result.duplicatesInSheet;
        self.postMessage({ 
          type: 'FIRST_SHEET_DONE', 
          sheetName: firstAllowed, 
          data: result.deduplicated,
          sheetNames: visibleSheets
        });
      }

      // 2. Process the REST of the sheets in the background
      visibleSheets.forEach(name => {
        if (name !== firstAllowed) {
          const result = processSheet(name);
          parsedDataBySheet[name] = result.deduplicated;
          totalDuplicates += result.duplicatesInSheet;
        }
      });

      // 3. Send final payload to save to cache
      self.postMessage({ type: 'PARSE_DONE', sheetNames: visibleSheets, parsedDataBySheet, totalDuplicates });
    }
  } catch (err) {
    self.postMessage({ type: 'ERROR', message: err.message });
  }
};
