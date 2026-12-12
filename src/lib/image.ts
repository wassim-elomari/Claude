/** Taille max (côté le plus long) des photos envoyées */
export const BACK_MAX = 1200
export const FRONT_MAX = 1000
export const AVATAR_SIZE = 400
const JPEG_QUALITY = 0.8
/** Format portrait 3:4, comme BeReal */
const RATIO = 3 / 4

function canvasToJpeg(canvas: HTMLCanvasElement, quality = JPEG_QUALITY): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Compression impossible'))), 'image/jpeg', quality)
  })
}

/**
 * Dessine une source (vidéo ou image) recadrée au centre selon le ratio
 * demandé, réduite à `maxH` pixels de haut, puis compressée en JPEG.
 */
function drawCropped(
  source: CanvasImageSource,
  srcW: number,
  srcH: number,
  ratio: number,
  maxH: number,
  mirror: boolean,
): Promise<Blob> {
  // zone recadrée dans la source
  let cw = srcW
  let ch = srcH
  if (srcW / srcH > ratio) cw = srcH * ratio
  else ch = srcW / ratio
  const cx = (srcW - cw) / 2
  const cy = (srcH - ch) / 2

  const outH = Math.round(Math.min(maxH, ch))
  const outW = Math.round(outH * ratio)
  const canvas = document.createElement('canvas')
  canvas.width = outW
  canvas.height = outH
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas indisponible')
  ctx.imageSmoothingQuality = 'high'
  if (mirror) {
    ctx.translate(outW, 0)
    ctx.scale(-1, 1)
  }
  ctx.drawImage(source, cx, cy, cw, ch, 0, 0, outW, outH)
  return canvasToJpeg(canvas)
}

/** Capture l'image actuelle de la caméra (portrait 3:4, compressée) */
export function captureVideoFrame(video: HTMLVideoElement, maxH: number, mirror: boolean): Promise<Blob> {
  const w = video.videoWidth
  const h = video.videoHeight
  if (!w || !h) return Promise.reject(new Error('Caméra pas prête'))
  return drawCropped(video, w, h, RATIO, maxH, mirror)
}

function loadImage(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error("Impossible de lire l'image"))
    }
    img.src = url
  })
}

/** Photo choisie dans la galerie → portrait 3:4 compressé */
export async function fileToKasPhoto(file: Blob, maxH: number): Promise<Blob> {
  const img = await loadImage(file)
  return drawCropped(img, img.naturalWidth, img.naturalHeight, RATIO, maxH, false)
}

/** Photo de profil → carré compressé */
export async function fileToAvatar(file: Blob): Promise<Blob> {
  const img = await loadImage(file)
  return drawCropped(img, img.naturalWidth, img.naturalHeight, 1, AVATAR_SIZE, false)
}
