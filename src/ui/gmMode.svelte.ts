// GM mode (step 6.2, decided 2026-12-06, the user): on while a campaign you run is open (its screen,
// or a sheet of one of its characters). The finder then shows the GM's material; otherwise it doesn't.
// Each open screen claims it and lets go when closed: the next screen can claim it before the last
// one has let go, so a count and not a flag.
let claims = $state(0)

export const gmMode = {
  get on(): boolean {
    return claims > 0
  },
}

/** Turns GM mode on for a screen; call what it returns when the screen closes. */
export function claimGmMode(): () => void {
  claims++
  let released = false
  return () => {
    if (!released) claims--
    released = true
  }
}
