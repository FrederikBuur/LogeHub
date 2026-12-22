/** Dates are plain `YYYY-MM-DD` strings from the API, shown in Danish. */

const danishLong = new Intl.DateTimeFormat('da-DK', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

const danishShort = new Intl.DateTimeFormat('da-DK', { day: 'numeric', month: 'short', timeZone: 'UTC' })

function toUtcDate(date: string) {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day))
}

/** E.g. "lørdag 14. marts 2026". Danish formatting says "lørdag den 14. marts"; we leave out "den". */
export function formatDanishDate(date: string) {
  return danishLong
    .formatToParts(toUtcDate(date))
    .map((part) => (part.type === 'literal' && part.value.trim() === 'den' ? ' ' : part.value))
    .join('')
}

/** E.g. "14. mar.", for the rows in the list. The year goes on its own line. */
export const formatShortDanishDate = (date: string) => danishShort.format(toUtcDate(date))

/** Today in Danish time, as `YYYY-MM-DD`. The Swedish locale happens to format dates that way. */
export function todayInDenmark() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Copenhagen' }).format(new Date())
}

const danishDay = new Intl.DateTimeFormat('da-DK', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Europe/Copenhagen',
})

/** The day of an ISO timestamp in Danish time, e.g. "21. december 2026". */
export function formatDanishDay(timestamp: string) {
  return danishDay.format(new Date(timestamp))
}
