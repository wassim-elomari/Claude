export type TeaType = 'mqerqeb' | 'cha3ra' | 'autre'
export type Gender = 'm' | 'f'

export interface Profile {
  id: string
  username: string
  avatar_path: string | null
  created_at: string
}

export type ProfileLite = Pick<Profile, 'id' | 'username' | 'avatar_path'>

export interface Kas {
  id: string
  session_id: string
  user_id: string
  num: number
  back_path: string
  front_path: string
  rating: number
  rghwa: number | null
  sokkar: number | null
  m9as7: number | null
  created_at: string
  updated_at: string
}

export interface Session {
  id: string
  user_id: string
  tea_type: TeaType
  tea_other: string | null
  made_by: string | null
  made_by_gender: Gender
  caption: string | null
  kas_count: number
  avg_rating: number | null
  avg_details: number | null
  last_kas_at: string
  created_at: string
  updated_at: string
  profile: ProfileLite | null
  kas: Kas[]
}

/** Champs d'une session qu'on peut écrire */
export interface SessionFields {
  tea_type: TeaType
  tea_other: string | null
  made_by: string | null
  made_by_gender: Gender
  caption: string | null
}

/** Notes d'un kas */
export interface KasRatings {
  rating: number
  rghwa: number | null
  sokkar: number | null
  m9as7: number | null
}

export const MAX_KAS = 3
