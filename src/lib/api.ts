import { BUCKET, supabase } from './supabase'
import { prefetchPhotos } from './photos'
import type { Kas, KasRatings, Profile, Session, SessionFields } from './types'
import { uuid } from './format'

/** Une session avec son auteur et ses kas (liens nommés pour éviter toute ambiguïté) */
const SESSION_SELECT =
  '*, profile:profiles!sessions_user_id_fkey(id, username, avatar_path), kas!kas_session_id_fkey(*)'

export const FEED_PAGE_SIZE = 10

function normalize(rows: unknown): Session[] {
  const list = (rows ?? []) as Session[]
  for (const s of list) {
    s.kas = (s.kas ?? []).slice().sort((a, b) => a.num - b.num)
    s.avg_rating = s.avg_rating == null ? null : Number(s.avg_rating)
    s.avg_details = s.avg_details == null ? null : Number(s.avg_details)
  }
  return list
}

export function sessionPhotoPaths(sessions: Session[]): string[] {
  const paths: string[] = []
  for (const s of sessions) {
    if (s.profile?.avatar_path) paths.push(s.profile.avatar_path)
    for (const k of s.kas) paths.push(k.back_path, k.front_path)
  }
  return paths
}

async function withPhotos(sessions: Session[]): Promise<Session[]> {
  await prefetchPhotos(sessionPhotoPaths(sessions))
  return sessions
}

async function currentUserId(): Promise<string> {
  const { data } = await supabase.auth.getSession()
  const id = data.session?.user.id
  if (!id) throw new Error('Auth session missing')
  return id
}

// ---------------------------------------------------------------- lecture

export async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
  if (error) throw error
  if (data?.avatar_path) await prefetchPhotos([data.avatar_path])
  return data as Profile | null
}

/** Fil : toutes les sessions, la plus récemment active en premier */
export async function fetchFeedPage(page: number): Promise<Session[]> {
  const from = page * FEED_PAGE_SIZE
  const { data, error } = await supabase
    .from('sessions')
    .select(SESSION_SELECT)
    .gt('kas_count', 0)
    .order('last_kas_at', { ascending: false })
    .order('id', { ascending: true })
    .range(from, from + FEED_PAGE_SIZE - 1)
  if (error) throw error
  return withPhotos(normalize(data))
}

export type RankingFilter = 'tous' | 'mqerqeb' | 'cha3ra'

/** Atay dyal simana : sessions complètes (3 kas) des 7 derniers jours */
export async function fetchRanking(filter: RankingFilter): Promise<Session[]> {
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
  let query = supabase.from('sessions').select(SESSION_SELECT).eq('kas_count', 3).gte('created_at', since)
  if (filter !== 'tous') query = query.eq('tea_type', filter)
  const { data, error } = await query
    .order('avg_rating', { ascending: false })
    .order('avg_details', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: true })
    .limit(50)
  if (error) throw error
  return withPhotos(normalize(data))
}

export async function fetchUserSessions(userId: string): Promise<Session[]> {
  const { data, error } = await supabase
    .from('sessions')
    .select(SESSION_SELECT)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(200)
  if (error) throw error
  return withPhotos(normalize(data))
}

/** Ta dernière session pas encore finie (1 ou 2 kas) */
export async function fetchOpenSession(userId: string): Promise<Session | null> {
  const { data, error } = await supabase
    .from('sessions')
    .select(SESSION_SELECT)
    .eq('user_id', userId)
    .gt('kas_count', 0)
    .lt('kas_count', 3)
    .order('last_kas_at', { ascending: false })
    .limit(1)
  if (error) throw error
  return normalize(data)[0] ?? null
}

export async function fetchSession(id: string): Promise<Session | null> {
  const { data, error } = await supabase.from('sessions').select(SESSION_SELECT).eq('id', id).maybeSingle()
  if (error) throw error
  if (!data) return null
  return (await withPhotos(normalize([data])))[0]
}

// ---------------------------------------------------------------- photos

async function uploadPhoto(path: string, blob: Blob): Promise<void> {
  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, {
    contentType: 'image/jpeg',
    cacheControl: '31536000',
    upsert: false,
  })
  if (error) throw error
}

async function removePhotos(paths: string[]): Promise<void> {
  if (!paths.length) return
  try {
    await supabase.storage.from(BUCKET).remove(paths)
  } catch {
    /* pas grave : au pire un fichier orphelin */
  }
}

// ---------------------------------------------------------------- profil

export async function createProfile(username: string, avatar: Blob | null): Promise<void> {
  const uid = await currentUserId()
  const { error } = await supabase.from('profiles').insert({ id: uid, username })
  if (error) throw error
  if (avatar) await setAvatar(avatar, null)
}

export async function setAvatar(avatar: Blob, oldPath: string | null): Promise<void> {
  const uid = await currentUserId()
  const path = `${uid}/avatar-${Date.now()}.jpg`
  await uploadPhoto(path, avatar)
  const { error } = await supabase.from('profiles').update({ avatar_path: path }).eq('id', uid)
  if (error) {
    await removePhotos([path])
    throw error
  }
  if (oldPath) await removePhotos([oldPath])
}

export async function renameProfile(username: string): Promise<void> {
  const uid = await currentUserId()
  const { error } = await supabase.from('profiles').update({ username }).eq('id', uid)
  if (error) throw error
}

// ---------------------------------------------------------------- kas

export interface PostKasInput {
  /** session existante (kas 2 ou 3) ; absent = nouvelle session */
  sessionId?: string
  /** infos de la nouvelle session (obligatoires si sessionId absent) */
  session?: SessionFields
  ratings: KasRatings
  back: Blob
  front: Blob
}

/** Envoie les 2 photos puis crée la session (si besoin) et le kas */
export async function postKas(input: PostKasInput): Promise<{ sessionId: string; kasId: string }> {
  const uid = await currentUserId()
  const isNew = !input.sessionId
  const sessionId = input.sessionId ?? uuid()
  const kasId = uuid()
  const backPath = `${uid}/${sessionId}/${kasId}-kas.jpg`
  const frontPath = `${uid}/${sessionId}/${kasId}-selfie.jpg`

  await Promise.all([uploadPhoto(backPath, input.back), uploadPhoto(frontPath, input.front)])

  try {
    if (isNew) {
      if (!input.session) throw new Error('Infos de session manquantes')
      const { error } = await supabase.from('sessions').insert({ id: sessionId, ...input.session })
      if (error) throw error
    }
    const { error } = await supabase.from('kas').insert({
      id: kasId,
      session_id: sessionId,
      back_path: backPath,
      front_path: frontPath,
      ...input.ratings,
    })
    if (error) {
      if (isNew) await supabase.from('sessions').delete().eq('id', sessionId)
      throw error
    }
  } catch (e) {
    await removePhotos([backPath, frontPath])
    throw e
  }
  return { sessionId, kasId }
}

export async function updateSession(id: string, fields: SessionFields): Promise<void> {
  const { error } = await supabase.from('sessions').update(fields).eq('id', id)
  if (error) throw error
}

export async function updateKas(id: string, ratings: KasRatings): Promise<void> {
  const { error } = await supabase.from('kas').update(ratings).eq('id', id)
  if (error) throw error
}

export async function deleteKas(kas: Kas): Promise<void> {
  const { error } = await supabase.from('kas').delete().eq('id', kas.id)
  if (error) throw error
  await removePhotos([kas.back_path, kas.front_path])
}

export async function deleteSession(session: Session): Promise<void> {
  const { error } = await supabase.from('sessions').delete().eq('id', session.id)
  if (error) throw error
  await removePhotos(session.kas.flatMap((k) => [k.back_path, k.front_path]))
}
