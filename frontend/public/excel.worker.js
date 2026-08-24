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

      // Helper function to process a sheet
      const processSheet = (name) => {
        const rawData = XLSX.utils.sheet_to_json(wb.Sheets[name], { defval: '' });
        const seen = new Set();
        const deduplicated = [];
        let duplicatesInSheet = 0;
        
        for (let i = 0; i < rawData.length; i++) {
          const rowStr = JSON.stringify(rawData[i]);
          if (!seen.has(rowStr)) {
            seen.add(rowStr);
            deduplicated.push(rawData[i]);
          } else {
            duplicatesInSheet++;
          }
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
