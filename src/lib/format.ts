import type { Gender, Session, TeaType } from './types'

export const TEA_LABELS: Record<TeaType, string> = {
  mqerqeb: 'Mqerqeb',
  cha3ra: 'Cha3ra',
  autre: 'Autre',
}

export function teaLabel(s: Pick<Session, 'tea_type' | 'tea_other'>): string {
  if (s.tea_type === 'autre') return s.tea_other?.trim() || 'Autre'
  return TEA_LABELS[s.tea_type]
}

/** "wjjdo Tonton" / "wjjdato Mama" */
export function madeByLine(s: Pick<Session, 'made_by' | 'made_by_gender'>): string | null {
  const who = s.made_by?.trim()
  if (!who) return null
  return `${s.made_by_gender === 'f' ? 'wjjdato' : 'wjjdo'} ${who}`
}

const FEMININE =
  /^(ma\s+|mon\s+)?(mama|mma|mmi|mami|maman|mère|mere|khalti|khalt|3mti|3amti|tata|tante|jedda|jdda|mima|lalla|ukhti|okhti|khti|sœur|soeur|sista|copine|meuf|cousine|voisine|tante)\b/i

/** Devine "wjjdato" pour les prénoms/mots féminins courants (on peut toujours changer) */
export function guessGender(name: string): Gender | null {
  return FEMININE.test(name.trim()) ? 'f' : null
}

/** 4,3 */
export function formatNote(n: number | null | undefined): string {
  if (n == null) return '–'
  return Number(n).toLocaleString('fr-FR', { maximumFractionDigits: 1 })
}

export function average(values: number[]): number | null {
  if (!values.length) return null
  return values.reduce((a, b) => a + b, 0) / values.length
}

/** "à l'instant", "il y a 5 min", "il y a 3 h", "hier", "il y a 4 j", "12 déc." */
export function timeAgo(iso: string, now: number = Date.now()): string {
  const t = new Date(iso).getTime()
  const sec = Math.max(0, Math.round((now - t) / 1000))
  if (sec < 60) return "à l'instant"
  const min = Math.floor(sec / 60)
  if (min < 60) return `il y a ${min} min`
  const h = Math.floor(min / 60)
  if (h < 24) return `il y a ${h} h`
  const d = Math.floor(h / 24)
  if (d === 1) return 'hier'
  if (d < 7) return `il y a ${d} j`
  return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
}

/** 18:42 */
export function clock(iso: string): string {
  return new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
}

export function ordinalKas(n: number): string {
  return n === 1 ? '1er kas' : `${n}e kas`
}

export function uuid(): string {
  const c = globalThis.crypto as Crypto & { randomUUID?: () => string }
  if (typeof c.randomUUID === 'function') return c.randomUUID()
  const b = c.getRandomValues(new Uint8Array(16))
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

/** Message d'erreur lisible pour l'utilisateur */
export function errorMessage(e: unknown): string {
  const raw =
    e && typeof e === 'object' && 'message' in e ? String((e as { message: unknown }).message) : String(e ?? '')
  if (/failed to fetch|network|load failed/i.test(raw)) return "Pas de réseau… réessaie quand t'as du réseau."
  if (/rate limit|too many|security purposes/i.test(raw))
    return 'Trop de demandes, attends quelques minutes et réessaie.'
  if (/token has expired|invalid.*(otp|token)|otp.*(expired|invalid)/i.test(raw))
    return 'Code faux ou expiré. Redemande un mail.'
  if (/déjà ses 3 kas/i.test(raw)) return 'Cette session a déjà ses 3 kas.'
  if (/profiles_username_lower_key|duplicate key/i.test(raw)) return 'Ce pseudo est déjà pris, trouve autre chose.'
  if (/jwt|not authenticated|auth session missing/i.test(raw)) return 'Ta connexion a expiré, reconnecte-toi.'
  return raw ? `Oups, ça a pas marché : ${raw}` : 'Oups, ça a pas marché.'
}
