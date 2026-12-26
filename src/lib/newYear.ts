// New Year special: shown from 1 January 2027 until the end of 7 January
// (Genna), Ethiopian time. It turns itself on and off; nothing to remove later.
//
// To see it before 1 January, open the site with ?newyear=1 (or ?newyear=genna
// for the Genna greeting). Add ?newyear=0 to hide it again.

const START = Date.parse('2027-01-01T00:00:00+03:00')
const GENNA = Date.parse('2027-01-06T00:00:00+03:00')
export const NEW_YEAR_END = Date.parse('2027-01-08T00:00:00+03:00')
export const NEW_YEAR_BONUS_DAYS = 7

export type Season = 'newyear' | 'genna' | null

function previewFlag(): string | null {
  try {
    const value = new URLSearchParams(window.location.search).get('newyear')
    if (value !== null) sessionStorage.setItem('segen-newyear', value)
    return value ?? sessionStorage.getItem('segen-newyear')
  } catch {
    return null
  }
}

export function season(now = Date.now()): Season {
  const flag = previewFlag()
  if (flag === 'genna') return 'genna'
  if (flag === '1') return 'newyear'
  if (flag === '0') return null
  if (now < START || now >= NEW_YEAR_END) return null
  return now >= GENNA ? 'genna' : 'newyear'
}

// True when a student sent their payment during the special week, so they get
// the 7 bonus days whenever Dleat approves it.
export function isNewYearPayment(createdAt: string): boolean {
  const t = Date.parse(createdAt)
  return t >= START && t < NEW_YEAR_END
}

export function timeLeft(now = Date.now()) {
  const ms = Math.max(0, NEW_YEAR_END - now)
  return {
    days: Math.floor(ms / 86_400_000),
    hours: Math.floor(ms / 3_600_000) % 24,
    minutes: Math.floor(ms / 60_000) % 60,
    seconds: Math.floor(ms / 1000) % 60,
  }
}
