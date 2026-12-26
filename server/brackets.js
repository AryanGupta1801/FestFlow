// A slot is either a team ID, an automatic bye, or the winner of a previous match.
export function makeBracket(ids, format) {
  const rounds = []
  const game = (home, away) => ({ home, away, winner: null, scores: null })
  if (format === 'Round robin') {
    const list = ids.slice()
    if (list.length % 2) list.push(null)
    for (let i = 1; i < list.length; i++) {
      const games = []
      for (let j = 0; j < list.length / 2; j++) {
        const a = list[j],
          b = list.at(-j - 1)
        if (a && b) games.push(game(a, b))
      }
      rounds.push(games)
      list.splice(1, 0, list.pop())
    }
  } else {
    const size = 2 ** Math.ceil(Math.log2(ids.length))
    for (let n = size / 2; n >= 1; n /= 2) {
      const matches = []
      for (let j = 0; j < n; j++) {
        let g = game(null, null)
        if (!rounds.length) {
          g = game(ids[j], ids[j + n] || null)
          if (!g.away) g.winner = g.home
        }
        matches.push(g)
      }
      rounds.push(matches)
    }
    advance(rounds)
  }
  return { format, rounds }
}
function advance(rounds) {
  for (let i = 1; i < rounds.length; i++) {
    rounds[i].forEach((game, j) => {
      const home = rounds[i - 1][2 * j].winner,
        away = rounds[i - 1][2 * j + 1].winner
      if (home !== game.home || away !== game.away)
        Object.assign(game, { home, away, winner: null, scores: null })
    })
  }
}
export function matchScore(bracket, game, a, b) {
  game.scores = [a, b]
  game.winner = a > b ? game.home : game.away
  if (bracket.format === 'Single elimination') advance(bracket.rounds)
}
