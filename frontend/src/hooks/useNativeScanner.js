import { Capacitor } from '@capacitor/core'
import { BarcodeScanner } from '@capacitor-mlkit/barcode-scanning'

/**
 * Ouvre le scanner natif si on est sur mobile,
 * sinon retourne null pour utiliser le fallback web.
 */
export async function scanBarcodeNative() {
  if (!Capacitor.isNativePlatform()) return null

  try {
    // Demander la permission caméra native
    const { camera } = await BarcodeScanner.requestPermissions()
    if (camera !== 'granted' && camera !== 'limited') {
      alert('Permission caméra refusée. Activez-la dans les paramètres de l\'application.')
      return null
    }

    // Lancer le scan natif
    const { barcodes } = await BarcodeScanner.scan()
    if (barcodes.length > 0) {
      return barcodes.map(b => b.rawValue)
    }
    return null
  } catch (err) {
    console.error('Native scan error:', err)
    return null
  }
}
