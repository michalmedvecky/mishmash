export function engagement(events) {
  const visits = new Map()
  const lastVisitBySession = new Map()
  let hasPlayed = false

  for (const event of events) {
    if (event.study !== 1 || event.visit == null || event.session == null) continue
    if (event.type === 'open' || event.type === 'task') {
      if (visits.has(event.visit) || !Number.isInteger(event.level) || event.level < 1) continue
      const visit = {
        entry: event,
        fromHomeAfterPlay: event.entry === 'home' && hasPlayed,
        attempts: [],
        exit: null,
        next: null,
      }
      const previous = lastVisitBySession.get(event.session)
      if (previous?.exit?.destination === 'level' && previous.exit.toLevel === event.level &&
          previous.entry.level + 1 === event.level && (event.entry === 'next' || event.entry === 'level')) {
        previous.next = visit
      }
      lastVisitBySession.set(event.session, visit)
      visits.set(event.visit, visit)
      continue
    }

    const visit = visits.get(event.visit)
    if (!visit || visit.entry.session !== event.session || visit.entry.level !== event.level || visit.exit) continue
    if (event.type === 'attempt') {
      visit.attempts.push(event)
      hasPlayed = true
    }
    if (event.type === 'exit' && ['home', 'stats', 'level', 'other'].includes(event.destination)) visit.exit = event
  }

  const homeReturn = { count: 0, eligible: 0 }
  const nextAfterWin = { count: 0, eligible: 0 }
  const exitAfterLoss = { count: 0, eligible: 0, unknown: 0 }
  const afterLoss = { changed: 0, same: 0, eligible: 0, unknown: 0 }
  const replaySolved = { count: 0, eligible: 0 }
  const times = []
  let playedVisits = 0

  for (const { entry, attempts, exit, next, fromHomeAfterPlay } of visits.values()) {
    if (fromHomeAfterPlay) {
      homeReturn.eligible++
      if (attempts.length) homeReturn.count++
    }
    if (entry.replay === true) {
      replaySolved.eligible++
      if (attempts.length) replaySolved.count++
    }
    if (!attempts.length) continue

    playedVisits++
    const firstTime = attempts[0].activeMs
    if (Number.isFinite(firstTime) && firstTime >= 0) times.push(firstTime)
    if (entry.replay === false && Number.isInteger(entry.levelCount) && entry.level < entry.levelCount &&
        attempts.some((attempt) => attempt.success === true)) {
      nextAfterWin.eligible++
      if (next?.entry.replay === false && next.attempts.length) nextAfterWin.count++
    }

    let sawLoss = false
    let lastAttempt
    for (const attempt of attempts) {
      if (lastAttempt?.success === false) {
        if (Array.isArray(attempt.changed)) {
          afterLoss.eligible++
          if (attempt.changed.length) afterLoss.changed++
          else afterLoss.same++
        } else afterLoss.unknown++
      }
      if (attempt.success === false) sawLoss = true
      lastAttempt = attempt
    }
    if (sawLoss) {
      if (lastAttempt.success === false) {
        if (exit) {
          exitAfterLoss.eligible++
          exitAfterLoss.count++
        } else exitAfterLoss.unknown++
      } else exitAfterLoss.eligible++
    }
  }

  times.sort((a, b) => a - b)
  const middle = Math.floor(times.length / 2)
  const medianMs = times.length === 0 ? null : times.length % 2 ? times[middle] : (times[middle - 1] + times[middle]) / 2
  return {
    visits: visits.size,
    playedVisits,
    firstAttempt: { count: times.length, eligible: playedVisits, medianMs },
    homeReturn,
    nextAfterWin,
    exitAfterLoss,
    afterLoss,
    replaySolved,
  }
}
