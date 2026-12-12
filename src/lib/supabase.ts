import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const key = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()

/** false si les variables d'environnement Supabase ne sont pas renseignées */
export const isConfigured = Boolean(url && key)

export const supabase = createClient(url || 'https://config-manquante.invalid', key || 'config-manquante', {
  auth: {
    // "implicit" : le lien magique marche même s'il s'ouvre dans un autre
    // navigateur que celui qui l'a demandé (cas de l'iPhone).
    flowType: 'implicit',
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
})

/** Nom du bucket Storage (privé) qui contient toutes les photos */
export const BUCKET = 'photos'
