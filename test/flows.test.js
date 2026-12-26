import test from 'node:test'
import assert from 'node:assert/strict'
import { seed } from '../server/seed.js'
import { change, visible } from '../server/actions.js'
import { makeBracket, matchScore } from '../server/brackets.js'
import { api } from '../server/api.js'

test('capacity, duplicate registrations, approval, revocation and waitlist', () => {
  const db = seed('events')
  db.events[0].capacity = 1
  const [s1, s2, s3] = seed().students
  const apply = (s) => change(db, s, false, { action: 'register', eventId: 'e0' })
  const review = (r, status) => change(db, null, true, { action: 'review', id: r.id, status })
  apply(s1)
  apply(s2)
  assert.throws(() => apply(s1), /already/)
  change(db, null, true, { action: 'bulk', ids: db.regs.map((r) => r.id) })
  assert.equal(db.regs[0].status, 'Approved')
  assert.equal(db.regs[1].status, 'Waitlisted')
  apply(s3)
  assert.equal(db.regs[2].status, 'Waitlisted')
  assert.throws(() => review(db.regs[1], 'Approved'), /capacity/)
  review(db.regs[0], 'Rejected')
  review(db.regs[1], 'Approved')
  assert.equal(db.regs[1].status, 'Approved')
  const own = visible(db, s2, false, false)
  assert.ok(own.notes.every((n) => n.to === 'direct'))
  assert.equal(own.notes[0].title, 'Sonic Bloom · Approved')
  assert.equal(visible(db, s3, false, false).notes.length, 1)
})

test('joining teams respects size, locks and leader succession', () => {
  const db = seed('events')
  const [s1, s2, s3] = seed().students
  change(db, s1, false, { action: 'register', eventId: 'e5', teamName: 'Blue' })
  const team = db.teams[0]
  const join = (s) => change(db, s, false, { action: 'register', eventId: 'e5', teamId: team.id })
  const lock = () => change(db, null, true, { action: 'lock', id: team.id })
  lock()
  assert.throws(() => join(s2), /open/)
  lock()
  join(s2)
  assert.throws(() => join(s3), /open/)
  change(db, s1, false, { action: 'withdraw', id: db.regs[0].id })
  assert.equal(team.leader, s2.id)
  join(s3)
  assert.equal(db.regs.length, 2)
})
test('a correction clears invalid later matches and retains independent winners', () => {
  const { rounds } = makeBracket(['a', 'b', 'c', 'd', 'e', 'f'], 'Single elimination')
  const play = (round, index, a = 2, b = 0) =>
    matchScore({ rounds, format: 'Single elimination' }, rounds[round][index], a, b)
  play(0, 0)
  play(0, 1)
  play(1, 0)
  play(1, 1)
  play(2, 0)
  assert.equal(rounds[2][0].winner, 'a')
  play(0, 0, 0, 2)
  assert.equal(rounds[1][0].winner, null)
  assert.equal(rounds[2][0].winner, null)
  assert.equal(rounds[2][0].away, 'c')
})
test('all round robin pairs occur once, including odd divisions', () => {
  for (const n of [2, 3, 4, 5, 12, 13]) {
    const ids = Array.from({ length: n }, (_, i) => 'id' + i)
    const { rounds } = makeBracket(ids, 'Round robin')
    const pairs = rounds.flat().map((g) => [g.home, g.away].sort().join('-'))
    assert.equal(pairs.length, (n * (n - 1)) / 2)
    assert.equal(pairs.length, new Set(pairs).size)
  }
})
test('results apply to all approved teammates, notify recipients and update standings', () => {
  const db = seed(),
    r = db.regs[0]
  change(db, null, true, { action: 'result', id: r.id, rank: 1, score: 52, remarks: 'Excellent' })
  const winners = db.regs.filter((x) => x.teamId === r.teamId)
  assert.ok(winners.every((x) => x.result.rank === 1))
  assert.deepEqual(
    db.notes[0].to,
    winners.map((w) => w.studentId)
  )
  const viewer = visible(db, null, false, false)
  assert.equal(viewer.notes.length, 0)
  assert.ok(!JSON.stringify(viewer).includes('Excellent'))
  assert.ok(viewer.students.every((s) => !s.email && !s.phone && !s.usn))
})
test('independent accounts persist across requests and only the organiser can approve', async (t) => {
  const backups = { ...process.env }
  t.after(() => {
    process.env = backups
  })
  process.env.ADMIN_PASSWORD = 'test-admin-only-in-suite'
  process.env.ADMIN_EMAIL = 'staff@example.test'
  process.env.FESTFLOW_SEED = 'events'
  const stores = new Map()
  const backend = {
    async load(k) {
      return structuredClone(stores.get(k))
    },
    async save(k, data, etag) {
      if (etag !== stores.get(k)?.etag) return false
      stores.set(k, { etag: (etag || 0) + 1, data: structuredClone(data) })
      return true
    },
  }
  function account() {
    let cookie = ''
    return async (payload, status = 200) => {
      const request = new Request('https://example.test/api/app', {
        method: payload ? 'POST' : 'GET',
        headers: { cookie, 'content-type': 'application/json', 'x-festflow': '1' },
        body: JSON.stringify(payload),
      })
      const response = await api(request, backend)
      const fresh = response.headers.getSetCookie()
      if (fresh.length) {
        assert.ok(fresh.every((c) => c.includes('HttpOnly') && c.includes('Secure')))
        cookie = fresh.map((c) => c.split(';')[0]).join('; ')
      }
      const body = await response.json()
      assert.equal(response.status, status, body.error)
      return body
    }
  }
  const student = account(),
    admin = account()
  const info = {
    action: 'signup',
    name: 'Test Student',
    college: 'PESU',
    branch: 'CSE',
    semester: 1,
    usn: 'FFTEST',
    phone: '9999999999',
    email: 'test@example.test',
    password: 'student-test',
  }
  const first = await student(info)
  assert.equal(first.me.password, undefined)
  const reg = (await student({ action: 'register', eventId: 'e0' })).regs[0]
  const approval = { action: 'review', id: reg.id, status: 'Approved' }
  await student(approval, 403)
  await admin({
    action: 'login',
    admin: true,
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
  })
  await admin(approval)
  assert.equal((await student()).regs[0].status, 'Approved')
  await student({ action: 'logout' })
  assert.equal((await student()).me, null)
  await student({ ...info, action: 'login' })
  assert.equal((await student()).me.email, info.email)
})
