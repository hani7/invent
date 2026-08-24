import { useEffect, useRef, useState } from 'react'
import { Html5Qrcode } from 'html5-qrcode'
import { iOSModalSheet } from './iOSModalSheet'
import { ScanLine, Camera } from 'lucide-react'

export function QRScannerModal({ open, onClose, onScan }) {
  const scannerRef = useRef(null)
  const [error, setError]     = useState(null)
  const [scanning, setScanning] = useState(false)

  useEffect(() => {
    if (!open) return

    let scanner
    const ELEMENT_ID = 'qr-scanner-region'

    const startScanner = async () => {
      try {
        scanner = new Html5Qrcode(ELEMENT_ID)
        scannerRef.current = scanner
        setScanning(true)
        setError(null)

        await scanner.start(
          { facingMode: 'environment' },
          { fps: 12, qrbox: { width: 240, height: 240 } },
          (decodedText) => {
            onScan(decodedText)
            onClose()
          },
          () => { /* scan frame error — ignore */ }
        )
      } catch (err) {
        setError('Camera access denied or not available.')
        setScanning(false)
      }
    }

    // Wait for the DOM element to mount inside the sheet
    const t = setTimeout(startScanner, 350)
    return () => clearTimeout(t)
  }, [open, onClose, onScan])

  useEffect(() => {
    if (!open && scannerRef.current) {
      scannerRef.current.stop().catch(() => {}).finally(() => {
        scannerRef.current = null
        setScanning(false)
      })
    }
  }, [open])

  return (
    <iOSModalSheet open={open} onClose={onClose} title="Scan Barcode / QR" height="75vh">
      <div className="flex flex-col items-center gap-4">
        {error ? (
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <Camera size={48} className="text-ios-gray" />
            <p className="text-ios-red font-medium">{error}</p>
            <p className="text-sm text-ios-gray">Allow camera access in your browser/app settings.</p>
          </div>
        ) : (
          <>
            <div className="relative w-full max-w-xs mx-auto">
              {/* Scanner area */}
              <div
                id="qr-scanner-region"
                className="w-full rounded-2xl overflow-hidden bg-black"
                style={{ minHeight: 260 }}
              />
              {/* Corner guides */}
              <div className="absolute inset-0 pointer-events-none">
                {['top-3 left-3', 'top-3 right-3 rotate-90', 'bottom-3 left-3 -rotate-90', 'bottom-3 right-3 rotate-180'].map((pos, i) => (
                  <div key={i} className={`absolute ${pos} w-8 h-8 border-[3px] border-ios-blue rounded-sm`} />
                ))}
              </div>
            </div>
            <div className="flex items-center gap-2 text-ios-gray text-sm">
              <ScanLine size={16} />
              {scanning ? 'Point camera at a barcode or QR code' : 'Starting camera…'}
            </div>
          </>
        )}
      </div>
    </iOSModalSheet>
  )
}
