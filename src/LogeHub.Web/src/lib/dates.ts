/** Dates are plain `YYYY-MM-DD` strings from the API, shown in Danish. */

const danishLong = new Intl.DateTimeFormat('da-DK', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

const danishLongNoYear = new Intl.DateTimeFormat('da-DK', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
})

const danishShort = new Intl.DateTimeFormat('da-DK', { day: 'numeric', month: 'short', timeZone: 'UTC' })

function toUtcDate(date: string) {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day))
}

/** Danish formatting says "lørdag den 14. marts"; we leave out "den". */
const formatWithoutDen = (format: Intl.DateTimeFormat, date: string) =>
  format
    .formatToParts(toUtcDate(date))
    .map((part) => (part.type === 'literal' && part.value.trim() === 'den' ? ' ' : part.value))
    .join('')

/** E.g. "lørdag 14. marts 2026". */
export const formatDanishDate = (date: string) => formatWithoutDen(danishLong, date)

/** E.g. "lørdag 14. marts", for a date ahead. With the year when it is a year or more away. */
export function formatNextDanishDate(date: string) {
  const today = todayInDenmark()
  const inAYear = `${Number(today.slice(0, 4)) + 1}${today.slice(4)}`
  return formatWithoutDen(date < inAYear ? danishLongNoYear : danishLong, date)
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
