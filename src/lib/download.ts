import { isNativeApp, nativePlugin } from './native'

interface RfFilePlugin {
  save(options: { name: string; mime: string; data: string }): Promise<{ saved?: boolean }>
}

function toBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '')
    reader.onerror = () => reject(reader.error ?? new Error('Gagal membaca berkas.'))
    reader.readAsDataURL(blob)
  })
}

function downloadInBrowser(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1500)
}

/**
 * Menyimpan berkas buatan aplikasi (PDF, CSV, backup). Di web memakai unduhan browser; di aplikasi Android
 * WebView mengabaikan unduhan blob, jadi berkas dikirim ke plugin native yang menyimpannya ke folder Unduhan.
 */
export function downloadBlob(blob: Blob, filename: string): void {
  const file = isNativeApp() ? nativePlugin<RfFilePlugin>('RfFile') : null
  if (!file) {
    downloadInBrowser(blob, filename)
    return
  }
  void toBase64(blob)
    .then((data) => file.save({ name: filename, mime: blob.type || 'application/octet-stream', data }))
    .catch(() => downloadInBrowser(blob, filename))
}
