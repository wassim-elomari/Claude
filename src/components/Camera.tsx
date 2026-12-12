import { useCallback, useEffect, useRef, useState } from 'react'
import { BACK_MAX, FRONT_MAX, captureVideoFrame, fileToKasPhoto } from '../lib/image'
import { CaptureButton } from './CaptureButton'
import { DualPhoto } from './DualPhoto'
import { IconClose, IconImage } from './Icons'
import { Spinner } from './Spinner'

export interface Shots {
  back: Blob
  front: Blob
  backUrl: string
  frontUrl: string
}

type Facing = 'environment' | 'user'
type Stage = 'starting' | 'ready' | 'shooting' | 'selfie' | 'review' | 'error'

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Attend que la vidéo affiche vraiment des images */
function waitForVideo(v: HTMLVideoElement): Promise<void> {
  return new Promise((resolve) => {
    let finished = false
    const finish = () => {
      if (!finished) {
        finished = true
        resolve()
      }
    }
    const afterFrames = () => {
      const rvfc = (
        v as HTMLVideoElement & {
          requestVideoFrameCallback?: (cb: () => void) => number
        }
      ).requestVideoFrameCallback?.bind(v)
      if (rvfc) rvfc(() => rvfc(finish))
      else setTimeout(finish, 250)
    }
    if (v.readyState >= 2 && v.videoWidth > 0) afterFrames()
    else v.addEventListener('loadeddata', afterFrames, { once: true })
    setTimeout(finish, 3000) // garde-fou
  })
}

function cameraErrorMessage(e: unknown): string {
  const name = e && typeof e === 'object' && 'name' in e ? String((e as { name: unknown }).name) : ''
  if (name === 'NotAllowedError' || name === 'SecurityError')
    return "T'as refusé la caméra. Autorise-la dans les réglages du téléphone (Safari/Chrome → Caméra), ou choisis tes photos."
  if (name === 'NotFoundError' || name === 'OverconstrainedError')
    return 'Pas de caméra trouvée. Choisis tes photos à la place.'
  if (name === 'NotReadableError') return 'La caméra est déjà utilisée par une autre app. Ferme-la et réessaie.'
  return 'Caméra indisponible. Choisis tes photos à la place.'
}

/**
 * Caméra façon BeReal : photo du kas (caméra arrière) puis selfie
 * automatique juste après (caméra avant). Les navigateurs ne savent pas
 * filmer avec les deux caméras en même temps, donc c'est l'une après l'autre.
 */
export function Camera({ title, onClose, onDone }: { title: string; onClose: () => void; onDone: (s: Shots) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const alive = useRef(true)
  const [stage, setStage] = useState<Stage>('starting')
  const [facing, setFacing] = useState<Facing>('environment')
  const [shots, setShots] = useState<Shots | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pickedBack, setPickedBack] = useState<Blob | null>(null)
  const handedOver = useRef(false)

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
  }, [])

  const open = useCallback(
    async (mode: Facing) => {
      stop()
      if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('no camera'), { name: 'NotFoundError' })
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: mode }, width: { ideal: 1920 }, height: { ideal: 1440 } },
      })
      if (!alive.current) {
        stream.getTracks().forEach((t) => t.stop())
        return
      }
      streamRef.current = stream
      setFacing(mode)
      const v = videoRef.current
      if (!v) return
      v.srcObject = stream
      await v.play().catch(() => {})
      await waitForVideo(v)
    },
    [stop],
  )

  const startBack = useCallback(async () => {
    setStage('starting')
    try {
      await open('environment')
      if (alive.current) setStage('ready')
    } catch (e) {
      setError(cameraErrorMessage(e))
      setStage('error')
    }
  }, [open])

  useEffect(() => {
    alive.current = true
    void startBack()
    return () => {
      alive.current = false
      stop()
    }
  }, [startBack, stop])

  // libère les aperçus abandonnés (ceux transmis à l'écran suivant restent)
  useEffect(() => {
    return () => {
      if (shots && !handedOver.current) {
        URL.revokeObjectURL(shots.backUrl)
        URL.revokeObjectURL(shots.frontUrl)
      }
    }
  }, [shots])

  function setResult(back: Blob, front: Blob) {
    setShots({ back, front, backUrl: URL.createObjectURL(back), frontUrl: URL.createObjectURL(front) })
    setStage('review')
  }

  async function shoot() {
    const v = videoRef.current
    if (!v || stage !== 'ready') return
    setStage('shooting')
    try {
      const back = await captureVideoFrame(v, BACK_MAX, false)
      setStage('selfie')
      let front: Blob
      try {
        await open('user')
        await sleep(700) // le temps que la caméra avant règle la lumière
        front = await captureVideoFrame(v, FRONT_MAX, true)
      } catch {
        // pas de caméra avant (ordi…) : on garde l'arrière en secours
        await open('environment')
        front = await captureVideoFrame(v, FRONT_MAX, false)
      }
      stop()
      if (alive.current) setResult(back, front)
    } catch (e) {
      setError(cameraErrorMessage(e))
      setStage('error')
    }
  }

  async function onPickFile(kind: 'back' | 'front', file: File | undefined) {
    if (!file) return
    try {
      const blob = await fileToKasPhoto(file, kind === 'back' ? BACK_MAX : FRONT_MAX)
      if (kind === 'back') setPickedBack(blob)
      else if (pickedBack) setResult(pickedBack, blob)
    } catch {
      setError('Impossible de lire cette photo, prends-en une autre.')
    }
  }

  function retake() {
    setShots(null)
    setPickedBack(null)
    void startBack()
  }

  const showVideo = stage === 'starting' || stage === 'ready' || stage === 'shooting' || stage === 'selfie'

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-ink pt-safe pb-safe">
      <div className="mx-auto flex h-14 w-full max-w-md items-center justify-between px-3">
        <button type="button" onClick={onClose} aria-label="Fermer" className="grid h-10 w-10 place-items-center">
          <IconClose />
        </button>
        <p className="font-display text-xl">{title}</p>
        <span className="w-10" />
      </div>

      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-3">
        <div
          className={`relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-surface ${showVideo ? '' : 'hidden'}`}
        >
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            className={`h-full w-full object-cover ${facing === 'user' ? '-scale-x-100' : ''}`}
          />
          {stage === 'starting' && (
            <div className="absolute inset-0 grid place-items-center">
              <Spinner className="h-8 w-8" />
            </div>
          )}
          {stage === 'selfie' && (
            <div className="absolute inset-x-0 bottom-6 flex justify-center">
              <span className="rounded-full bg-ink/80 px-5 py-2 font-display text-2xl text-gold">Selfie ! Souris…</span>
            </div>
          )}
        </div>

        {stage === 'review' && shots && <DualPhoto backUrl={shots.backUrl} frontUrl={shots.frontUrl} />}

        {stage === 'error' && (
          <div className="rounded-2xl border border-line bg-surface p-5">
            <p className="text-sm text-muted">{error}</p>
            <div className="mt-4 space-y-2">
              <label className="flex cursor-pointer items-center gap-3 rounded-2xl bg-ink px-4 py-3 font-semibold">
                <IconImage width={20} height={20} />
                {pickedBack ? '1. Photo du kas ✓' : '1. Photo du kas'}
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => void onPickFile('back', e.target.files?.[0])}
                />
              </label>
              <label
                className={`flex items-center gap-3 rounded-2xl bg-ink px-4 py-3 font-semibold ${pickedBack ? 'cursor-pointer' : 'opacity-40'}`}
              >
                <IconImage width={20} height={20} />
                2. Ton selfie
                <input
                  type="file"
                  accept="image/*"
                  capture="user"
                  disabled={!pickedBack}
                  className="hidden"
                  onChange={(e) => void onPickFile('front', e.target.files?.[0])}
                />
              </label>
              <button type="button" onClick={retake} className="w-full py-2 text-sm text-gold">
                Réessayer la caméra
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="mx-auto flex h-32 w-full max-w-md items-center justify-center px-4">
        {(stage === 'ready' || stage === 'shooting' || stage === 'starting' || stage === 'selfie') && (
          <CaptureButton onClick={() => void shoot()} disabled={stage !== 'ready'} />
        )}
        {stage === 'review' && shots && (
          <div className="flex w-full gap-3">
            <button
              type="button"
              onClick={retake}
              className="flex-1 rounded-2xl border border-line py-3.5 font-semibold"
            >
              Reprendre
            </button>
            <button
              type="button"
              onClick={() => {
                handedOver.current = true
                onDone(shots)
              }}
              className="flex-1 rounded-2xl bg-atay py-3.5 font-semibold text-white active:bg-atay-dark"
            >
              Continuer
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
