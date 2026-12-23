const dateFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Denver', weekday: 'short', month: 'short', day: 'numeric'
})
const timeFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Denver', hour: 'numeric', minute: '2-digit'
})

export function releaseLabel(at) {
  return dateFormat.format(at) + ' · ' + timeFormat.format(at).replace(':00', '') + ' MT'
}

// No release time or no upload for this edition means no link.
export function availability(episode, minutes, now) {
  const at = Date.parse(episode.releaseAt)
  const id = episode.videos[minutes]
  if (!id || !Number.isFinite(at)) return { state: 'soon' }
  return now < at ? { state: 'locked', at } : { state: 'open', id }
}

export function countdown(ms) {
  const seconds = Math.ceil(ms / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)
  if (days) return days + 'd ' + (hours % 24) + 'h ' + (minutes % 60) + 'm'
  if (hours) return hours + 'h ' + (minutes % 60) + 'm ' + (seconds % 60) + 's'
  return (minutes ? minutes + 'm ' : '') + (seconds % 60) + 's'
}
