const XLSX = require('./frontend/node_modules/xlsx');
const fs = require('fs');
const path = require('path');

// Chemins des fichiers
const inputFilePath = path.join(require('os').homedir(), 'Downloads', 'SITUATION MAGASINS AU 10.08.2026.xlsx');
const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
const outputFilePath = path.join(require('os').homedir(), 'Downloads', `SITUATION MAGASINS AU 10.08.2026_FILTRE_${timestamp}.xlsx`);

console.log(`Début de l'analyse du fichier : ${inputFilePath}`);

try {
  // Vérifier si le fichier existe
  if (!fs.existsSync(inputFilePath)) {
    console.error(`❌ Erreur : Le fichier n'a pas été trouvé à l'emplacement : ${inputFilePath}`);
    console.error(`Assurez-vous que le nom du fichier est exactement "SITUATION MAGASINS AU 10.08.2026.xlsx" et qu'il est dans vos Téléchargements.`);
    process.exit(1);
  }

  // 1. Lire le fichier Excel
  console.log(`Lecture du fichier en cours... Cela peut prendre quelques secondes.`);
  const workbook = XLSX.readFile(inputFilePath, { cellDates: true });
  
  const newWorkbook = XLSX.utils.book_new();
  let totalDuplicatesGlobal = 0;

  // 2. Parcourir chaque feuille (Sheet)
  workbook.SheetNames.forEach(sheetName => {
    console.log(`\n▶ Analyse de la feuille : "${sheetName}"`);
    
    // Convertir la feuille en format JSON
    const rawData = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], { defval: '' });
    const initialCount = rawData.length;
    
    // Si la feuille est vide, on la garde telle quelle
    if (initialCount === 0) {
      console.log(`  La feuille est vide. Ignorée.`);
      XLSX.utils.book_append_sheet(newWorkbook, workbook.Sheets[sheetName], sheetName);
      return;
    }

    // 3. Procédure de suppression des doublons
    const seen = new Set();
    const deduplicatedData = [];
    let duplicatesRemoved = 0;

    for (let i = 0; i < rawData.length; i++) {
      // Créer une empreinte textuelle de la ligne entière
      const rowStr = JSON.stringify(rawData[i]);
      
      if (!seen.has(rowStr)) {
        seen.add(rowStr);
        deduplicatedData.push(rawData[i]); // Ligne unique conservée
      } else {
        duplicatesRemoved++; // Doublon détecté et ignoré
      }
    }

    totalDuplicatesGlobal += duplicatesRemoved;

    console.log(`  Lignes initiales : ${initialCount}`);
    console.log(`  Doublons supprimés : ${duplicatesRemoved}`);
    console.log(`  Lignes conservées : ${deduplicatedData.length}`);

    // 4. Reconvertir les données nettoyées en feuille Excel
    const newWorksheet = XLSX.utils.json_to_sheet(deduplicatedData);
    XLSX.utils.book_append_sheet(newWorkbook, newWorksheet, sheetName);
  });

  // 5. Sauvegarder le nouveau fichier avec compression maximale
  console.log(`\nSauvegarde du fichier filtré en cours (avec compression)...`);
  XLSX.writeFile(newWorkbook, outputFilePath, { compression: true });

  console.log(`\n✅ Terminé avec succès !`);
  console.log(`📊 TOTAL DES DOUBLONS SUPPRIMÉS : ${totalDuplicatesGlobal}`);
  console.log(`📁 Fichier sauvegardé sous : ${outputFilePath}`);

} catch (error) {
  console.error(`\n❌ Une erreur inattendue s'est produite :`);
  console.error(error.message);
}
