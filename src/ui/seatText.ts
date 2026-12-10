// "✓ Joined 10 Dec · last change by the player 14:32" (Phase 13, asked for by the user 2026-12-10):
// what the GM sees for an invited character, from the players' file as the GM's last round read it.
import { t } from '../texts/texts'

/** "14:32" today, else "9 Dec, 14:32". */
export function when(iso: string | undefined): string {
  if (!iso) return ''
  const d = new Date(iso)
  const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  return d.toDateString() === new Date().toDateString() ? time : `${d.toLocaleDateString([], { day: 'numeric', month: 'short' })}, ${time}`
}

export type Seat = { joinedAt?: string; changedAt?: string }

/** The line under an invited character: joined or not yet, and the player's last change. */
export function seatText(seat: Seat | undefined): string {
  const parts = [seat?.joinedAt ? t('drive.seat.joined', { time: when(seat.joinedAt) }) : t('drive.seat.notJoined')]
  if (seat?.changedAt) parts.push(t('drive.seat.changed', { time: when(seat.changedAt) }))
  return parts.join(' · ')
}
