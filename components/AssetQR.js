'use client'

import { QRCodeSVG } from 'qrcode.react'

export default function AssetQR({ token, url, assetCode, name }) {
  const value = url || token

  return (
    <div className="bg-white rounded-xl border border-brand-ice/60 shadow-sm p-6 text-center">
      <h2 className="font-semibold text-lg mb-1">QR Code Aset</h2>
      <p className="text-xs text-brand-blue/70 mb-4">
        Scan QR untuk membuka data aset ini di halaman Scan.
      </p>
      <div id="asset-qr" className="flex flex-col items-center gap-2">
        <QRCodeSVG value={value} size={180} level="M" />
        <p className="font-mono text-xs text-gray-500 break-all">{token}</p>
        <p className="text-sm font-medium">{assetCode}</p>
        <p className="text-xs text-gray-500">{name}</p>
      </div>
      <button
        type="button"
        onClick={() => window.print()}
        className="mt-4 bg-gray-800 text-white px-4 py-2 rounded-xl hover:bg-gray-900 print:hidden"
      >
        Cetak QR
      </button>
    </div>
  )
}
