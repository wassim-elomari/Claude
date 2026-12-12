import { useEffect, useSyncExternalStore } from 'react'
import { BUCKET, supabase } from './supabase'

/**
 * Les photos sont dans un bucket PRIVÉ : pour les afficher il faut une URL
 * signée (valable 1 h). On les demande par paquets et on les garde en mémoire.
 */
const TTL_SECONDS = 60 * 60
const cache = new Map<string, { url: string; expiresAt: number }>()
const listeners = new Set<() => void>()
const pending = new Set<string>()
let flushTimer: ReturnType<typeof setTimeout> | null = null

function notify() {
  listeners.forEach((l) => l())
}

export function cachedUrl(path: string | null | undefined): string | null {
  if (!path) return null
  const hit = cache.get(path)
  // on considère l'URL périmée 5 min avant sa vraie expiration
  return hit && hit.expiresAt - 5 * 60_000 > Date.now() ? hit.url : null
}

/** Signe toutes les photos manquantes (par paquets de 100) */
export async function signPaths(paths: Array<string | null | undefined>): Promise<void> {
  const missing = [...new Set(paths.filter((p): p is string => Boolean(p)))].filter((p) => !cachedUrl(p))
  if (!missing.length) return
  for (let i = 0; i < missing.length; i += 100) {
    const chunk = missing.slice(i, i + 100)
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUrls(chunk, TTL_SECONDS)
    if (error) throw error
    const expiresAt = Date.now() + TTL_SECONDS * 1000
    for (const item of data ?? []) {
      if (item.path && item.signedUrl) cache.set(item.path, { url: item.signedUrl, expiresAt })
    }
  }
  notify()
}

/** Version "sans erreur" : si ça rate, les images retenteront toutes seules */
export async function prefetchPhotos(paths: Array<string | null | undefined>): Promise<void> {
  try {
    await signPaths(paths)
  } catch {
    /* rien */
  }
}

function requestSign(path: string) {
  pending.add(path)
  if (flushTimer) return
  flushTimer = setTimeout(() => {
    const batch = [...pending]
    pending.clear()
    flushTimer = null
    void prefetchPhotos(batch)
  }, 20)
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** URL signée d'une photo (null tant qu'elle n'est pas prête) */
export function useSignedUrl(path: string | null | undefined): string | null {
  const url = useSyncExternalStore(subscribe, () => cachedUrl(path))
  useEffect(() => {
    if (path && !url) requestSign(path)
  }, [path, url])
  return url
}

/** Force une nouvelle signature (ex : image qui n'a pas chargé) */
export function invalidatePhoto(path: string) {
  cache.delete(path)
  requestSign(path)
}

export function clearPhotoCache() {
  cache.clear()
  notify()
  // vide aussi le cache du service worker
  if ('caches' in window) void caches.delete('rateatay-photos')
}
