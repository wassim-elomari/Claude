import { useState } from 'react'
import type { Gender, KasRatings, SessionFields, TeaType } from '../lib/types'
import { guessGender } from '../lib/format'
import { Pill } from './Badges'
import { Stars } from './Stars'

export interface SessionDraft {
  tea_type: TeaType | null
  tea_other: string
  made_by: string
  made_by_gender: Gender
  caption: string
}

export interface RatingsDraft {
  rating: number | null
  rghwa: number | null
  sokkar: number | null
  m9as7: number | null
}

export const EMPTY_SESSION: SessionDraft = {
  tea_type: null,
  tea_other: '',
  made_by: '',
  made_by_gender: 'm',
  caption: '',
}
export const EMPTY_RATINGS: RatingsDraft = { rating: null, rghwa: null, sokkar: null, m9as7: null }
export const CAPTION_MAX = 280

export function sessionDraftValid(d: SessionDraft): boolean {
  return d.tea_type !== null && (d.tea_type !== 'autre' || d.tea_other.trim().length > 0)
}

export function toSessionFields(d: SessionDraft): SessionFields {
  return {
    tea_type: d.tea_type ?? 'autre',
    tea_other: d.tea_type === 'autre' ? d.tea_other.trim().slice(0, 40) : null,
    made_by: d.made_by.trim().slice(0, 60) || null,
    made_by_gender: d.made_by_gender,
    caption: d.caption.trim().slice(0, CAPTION_MAX) || null,
  }
}

export function fromSessionFields(f: SessionFields): SessionDraft {
  return {
    tea_type: f.tea_type,
    tea_other: f.tea_other ?? '',
    made_by: f.made_by ?? '',
    made_by_gender: f.made_by_gender,
    caption: f.caption ?? '',
  }
}

export function toKasRatings(r: RatingsDraft): KasRatings {
  return { rating: r.rating ?? 1, rghwa: r.rghwa, sokkar: r.sokkar, m9as7: r.m9as7 }
}

function Label({ children, hint }: { children: string; hint?: string }) {
  return (
    <p className="mb-2 text-sm font-semibold">
      {children} {hint && <span className="font-normal text-muted">{hint}</span>}
    </p>
  )
}

const inputClass =
  'w-full rounded-2xl border border-line bg-surface px-4 py-3 text-white placeholder:text-muted focus:border-gold focus:outline-none'

/** Type de thé, Chkoun wjjdo ?, petit mot */
export function SessionFieldsEditor({ value, onChange }: { value: SessionDraft; onChange: (d: SessionDraft) => void }) {
  const [genderTouched, setGenderTouched] = useState(false)
  const set = (patch: Partial<SessionDraft>) => onChange({ ...value, ...patch })

  return (
    <div className="space-y-6">
      <section>
        <Label hint="(obligatoire)">Type de thé</Label>
        <div className="flex flex-wrap gap-2">
          {(['mqerqeb', 'cha3ra', 'autre'] as const).map((t) => (
            <Pill key={t} active={value.tea_type === t} onClick={() => set({ tea_type: t })}>
              {t === 'mqerqeb' ? 'Mqerqeb' : t === 'cha3ra' ? 'Cha3ra' : 'Autre'}
            </Pill>
          ))}
        </div>
        {value.tea_type === 'autre' && (
          <input
            autoFocus
            maxLength={40}
            placeholder="C'est quoi ? (chiba, louiza…)"
            value={value.tea_other}
            onChange={(e) => set({ tea_other: e.target.value })}
            className={`${inputClass} mt-3`}
          />
        )}
      </section>

      <section>
        <div className="mb-2 flex items-center justify-between">
          <p className="text-sm font-semibold">Chkoun wjjdo ?</p>
          <div className="flex rounded-full border border-line p-0.5 text-xs font-semibold">
            {(['m', 'f'] as const).map((g) => (
              <button
                key={g}
                type="button"
                aria-pressed={value.made_by_gender === g}
                onClick={() => {
                  setGenderTouched(true)
                  set({ made_by_gender: g })
                }}
                className={`rounded-full px-3 py-1 ${value.made_by_gender === g ? 'bg-white text-ink' : 'text-muted'}`}
              >
                {g === 'm' ? 'wjjdo' : 'wjjdato'}
              </button>
            ))}
          </div>
        </div>
        <input
          maxLength={60}
          placeholder="Mama, tonton, un café…"
          value={value.made_by}
          onChange={(e) => {
            const made_by = e.target.value
            const guess = genderTouched ? null : guessGender(made_by)
            set({ made_by, made_by_gender: guess ?? (genderTouched ? value.made_by_gender : 'm') })
          }}
          className={inputClass}
        />
      </section>

      <section>
        <Label hint="(facultatif)">Petit mot</Label>
        <textarea
          rows={3}
          maxLength={CAPTION_MAX}
          placeholder="Un petit mot sur ton atay…"
          value={value.caption}
          onChange={(e) => set({ caption: e.target.value })}
          className={`${inputClass} resize-none`}
        />
        <p className="mt-1 text-right text-xs text-muted">
          {value.caption.length}/{CAPTION_MAX}
        </p>
      </section>
    </div>
  )
}

/** Note (obligatoire), Rghwa, Sokkar, M9as7 */
export function RatingsEditor({ value, onChange }: { value: RatingsDraft; onChange: (r: RatingsDraft) => void }) {
  const set = (patch: Partial<RatingsDraft>) => onChange({ ...value, ...patch })
  const rows = [
    { key: 'rghwa', label: 'Rghwa' },
    { key: 'sokkar', label: 'Sokkar' },
    { key: 'm9as7', label: 'M9as7' },
  ] as const
  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <div className="flex items-center justify-between">
        <p className="font-semibold">
          Note <span className="text-sm font-normal text-muted">(obligatoire)</span>
        </p>
        <span className="font-display text-xl">
          <span className="text-gold">{value.rating ?? '–'}</span>/5
        </span>
      </div>
      <div className="mt-2">
        <Stars value={value.rating} onChange={(v) => set({ rating: v })} required size={34} label="Note" />
      </div>
      <div className="mt-4 space-y-2.5 border-t border-line pt-4">
        {rows.map((r) => (
          <div key={r.key} className="flex items-center justify-between">
            <span className="text-sm font-semibold">{r.label}</span>
            <Stars value={value[r.key]} onChange={(v) => set({ [r.key]: v })} size={26} label={r.label} />
          </div>
        ))}
      </div>
    </div>
  )
}
