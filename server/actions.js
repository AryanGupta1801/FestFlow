import { randomUUID as id } from 'node:crypto'
import { branches, colleges, categories, statuses, art, stateOf, teamState, isActive } from '../shared.js'
import { makeBracket, matchScore } from './brackets.js'

export function check(condition, message, status = 400) {
  if (!condition) throw Object.assign(new Error(message), { status })
}
export function str(value, label, max = 120, min = 1) {
  check(
    typeof value === 'string' && value.trim().length >= min && value.trim().length <= max,
    'Check ' + label + ' (' + min + '–' + max + ' characters).'
  )
  return value.trim()
}
function num(value, min = 0, max = 10000000) {
  check(
    value !== '' && value != null && Number.isInteger(+value) && +value >= min && +value <= max,
    'Enter a number between ' + min + ' and ' + max + '.'
  )
  return +value
}
const oneOf = (val, opts) => {
  check(opts.includes(val), 'Choose a valid option.')
  return val
}
const find = (list, key) => {
  const item = list.find((x) => x.id === key)
  check(item, 'This record is no longer available.', 404)
  return item
}
export function profile(p) {
  const phone = str(p.phone, 'phone', 15, 10),
    usn = str(p.usn, 'student ID', 24, 3).toUpperCase()
  check(/^\+?\d{10,14}$/.test(phone), 'Enter a valid phone number.')
  check(/^[A-Z0-9-]+$/.test(usn), 'Use letters, digits or hyphens for your student ID.')
  return {
    name: str(p.name, 'full name', 65, 2),
    college: oneOf(p.college, Object.keys(colleges)),
    branch: oneOf(p.branch, branches),
    semester: num(p.semester, 1, 8),
    phone,
    usn,
  }
}
function eventData(p) {
  const date = str(p.date, 'date', 10),
    time = str(p.time, 'time', 5)
  check(
    /^\d{4}-\d\d-\d\d$/.test(date) &&
      Number.isFinite(Date.parse(date)) &&
      new Date(date).toISOString().slice(0, 10) === date &&
      /^([01]\d|2[0-3]):[0-5]\d$/.test(time),
    'Choose a valid event date and time.'
  )
  const capacity = num(p.capacity, 1, 100000),
    min = num(p.min, 1, Math.min(capacity, 100)),
    max = num(p.max, min, Math.min(capacity, 100))
  return {
    date,
    time,
    capacity,
    min,
    max,
    name: str(p.name, 'event name', 60),
    venue: str(p.venue, 'venue', 90),
    description: str(p.description, 'description', 2500),
    status: oneOf(p.status, ['Upcoming', 'Ongoing', 'Completed', 'Cancelled']),
    featured: !!p.featured,
    category: oneOf(p.category, categories),
    college: oneOf(p.college, Object.keys(colleges)),
    prize: num(p.prize),
    art: oneOf(p.art, art),
  }
}
export function visible(db, user, admin, demo) {
  const me = user ? studentView(user) : admin ? { id: 'admin', name: 'Administrator' } : null
  const own = (r) => user && r.studentId === user.id
  const registered = new Set(
    db.regs.filter((r) => r.status === 'Approved' || (r.teamId && isActive(r))).map((r) => r.studentId)
  )
  return {
    me,
    admin,
    demo,
    events: db.events,
    teams: db.teams,
    brackets: db.brackets,
    students: admin
      ? db.students.map(({ password, saved, read, ...details }) => details)
      : db.students
          .filter((s) => registered.has(s.id))
          .map(({ name, id, college }) => ({ name, id, college })),
    regs: admin
      ? db.regs
      : db.regs
          .filter((r) => own(r) || r.status === 'Approved' || (r.teamId && isActive(r)))
          .map((r) =>
            own(r)
              ? r
              : {
                  eventId: r.eventId,
                  teamId: r.teamId,
                  studentId: r.studentId,
                  status: r.status,
                  result: r.result && { rank: r.result.rank, score: r.result.score },
                }
          ),
    notes: db.notes
      .filter((n) => admin || (user && (!n.to || n.to.includes(user.id))))
      .map((n) => (admin ? n : { ...n, to: n.to ? 'direct' : null })),
  }
}
function studentView({ password, ...fields }) {
  return fields
}
export function change(db, student, admin, p) {
  const now = new Date().toISOString()
  function notify(to, title, message, type = 'Info', audience = 'Personal') {
    db.notes.unshift({ id: id(), created: now, title, message, to, type, audience })
  }
  const eventRegs = (key) => db.regs.filter((r) => r.eventId === key)
  const approved = (key) => eventRegs(key).filter((r) => r.status === 'Approved').length
  const members = (key) => db.regs.filter((r) => r.teamId === key && isActive(r))
  const event = () => find(db.events, p.eventId)
  const unlocked = (key) =>
    check(
      !db.brackets.some((b) => b.eventId === key),
      'Remove the published bracket before changing the roster.'
    )
  if (!admin) {
    check(student, 'Please sign in to continue.', 401)
    const uid = student.id
    switch (p.action) {
      case 'save': {
        const key = event().id
        if (student.saved.includes(key)) student.saved = student.saved.filter((x) => x !== key)
        else student.saved.push(key)
        return
      }
      case 'read': {
        student.read = [
          ...new Set([
            ...student.read,
            ...db.notes
              .filter((n) => (!n.to || n.to.includes(uid)) && (!p.id || p.id === n.id))
              .map((n) => n.id),
          ]),
        ]
        return
      }
      case 'register': {
        const ev = event()
        check(stateOf(ev) === 'Upcoming', 'Registration has closed.')
        unlocked(ev.id)
        check(
          !eventRegs(ev.id).some((r) => r.studentId === uid),
          'You already have a registration for this event.'
        )
        let team
        if (ev.max > 1) {
          if (p.teamId) {
            team = find(db.teams, p.teamId)
            check(
              team.eventId === ev.id && teamState(team, ev, db.regs) === 'Open',
              'This team is no longer open.'
            )
          } else {
            const name = str(p.teamName, 'team name', 40, 2)
            check(
              !db.teams.some((t) => t.eventId === ev.id && t.name.toLowerCase() === name.toLowerCase()),
              'That team name is already taken.'
            )
            team = { id: id(), name, eventId: ev.id, leader: uid }
            db.teams.push(team)
          }
        }
        const status = approved(ev.id) >= ev.capacity ? 'Waitlisted' : 'Pending'
        db.regs.push({ id: id(), studentId: uid, eventId: ev.id, teamId: team?.id, status, created: now })
        notify(
          [uid],
          ev.name + ' · ' + status,
          status === 'Pending'
            ? 'Your registration is waiting for organiser approval.'
            : 'You joined the waitlist. You’ll be notified if your spot is approved.'
        )
        return
      }
      case 'withdraw': {
        const r = find(db.regs, p.id)
        check(
          r.studentId === uid &&
            r.status !== 'Rejected' &&
            !r.result &&
            stateOf(find(db.events, r.eventId)) === 'Upcoming',
          'You cannot withdraw this registration.'
        )
        unlocked(r.eventId)
        db.regs.splice(db.regs.indexOf(r), 1)
        if (r.teamId) {
          const t = find(db.teams, r.teamId)
          if (!db.regs.some((a) => a.teamId === r.teamId)) db.teams = db.teams.filter((x) => x.id !== t.id)
          else if (t.leader === uid) t.leader = members(t.id)[0]?.studentId || null
        }
        return
      }
      default:
        check(false, 'Administrator access required.', 403)
    }
  }
  function review(r, next, bulk = false) {
    const ev = find(db.events, r.eventId)
    check(!r.result, 'Clear the result before changing this registration.')
    unlocked(ev.id)
    if (next === 'Approved' && r.status !== 'Approved' && approved(ev.id) >= ev.capacity) {
      check(bulk, 'Event capacity reached. You can waitlist this registration.')
      next = 'Waitlisted'
    }
    if (r.teamId) {
      const t = find(db.teams, r.teamId)
      if (!isActive(r) && next !== 'Rejected') check(members(t.id).length < ev.max, 'This team is full.')
      if (next === 'Rejected' && t.leader === r.studentId)
        t.leader = members(t.id).find((x) => x.id !== r.id)?.studentId || null
      if (next !== 'Rejected' && !t.leader) t.leader = r.studentId
    }
    r.status = next
    notify(
      [r.studentId],
      ev.name + ' · ' + next,
      'Your registration for ' + ev.name + ' is now ' + next.toLowerCase() + '.',
      next === 'Approved' ? 'Success' : 'Info'
    )
  }
  switch (p.action) {
    case 'event': {
      const data = eventData(p)
      if (data.featured && stateOf(data) === 'Upcoming') {
        check(
          db.events.filter((e) => e.featured && e.id !== p.eventId && stateOf(e) === 'Upcoming').length < 6,
          'Unfeature an event first. Discover has six featured slots.'
        )
      }
      if (!p.eventId) {
        db.events.push({ ...data, id: id() })
        return
      }
      const ev = event()
      check(data.capacity >= approved(ev.id), 'Capacity must cover all approved students.')
      if (eventRegs(ev.id).length) {
        check(data.max > 1 === ev.max > 1, 'The format cannot change after registration starts.')
        check(
          !db.teams.some((t) => t.eventId === ev.id && members(t.id).length > data.max),
          'Existing teams exceed this limit.'
        )
        if (data.min !== ev.min || data.max !== ev.max) unlocked(ev.id)
        if (['name', 'date', 'time', 'venue', 'status'].some((k) => ev[k] !== data[k]))
          notify(
            eventRegs(ev.id).map((r) => r.studentId),
            'Updated · ' + ev.name,
            data.name + ' · ' + data.date + ' · ' + data.time + ' IST · ' + data.venue + ' · ' + data.status
          )
      }
      Object.assign(ev, data)
      return
    }
    case 'delete': {
      const ev = event(),
        key = ev.id
      const regs = eventRegs(key)
      if (regs.length)
        notify(
          regs.map((r) => r.studentId),
          'Cancelled · ' + ev.name,
          'The organiser has removed this event.',
          'Warning'
        )
      db.events = db.events.filter((e) => e.id !== key)
      for (const list of ['regs', 'teams', 'brackets']) db[list] = db[list].filter((x) => x.eventId !== key)
      db.students.forEach((s) => {
        s.saved = s.saved.filter((k) => k !== key)
      })
      return
    }
    case 'review':
      review(find(db.regs, p.id), oneOf(p.status, statuses))
      return
    case 'bulk': {
      check(Array.isArray(p.ids) && p.ids.length, 'Select pending registrations.')
      db.regs
        .filter((r) => p.ids.includes(r.id) && r.status === 'Pending')
        .forEach((r) => review(r, 'Approved', true))
      return
    }
    case 'lock': {
      const team = find(db.teams, p.id)
      team.locked = !team.locked
      return
    }
    case 'result': {
      const reg = find(db.regs, p.id),
        ev = find(db.events, reg.eventId)
      check(reg.status === 'Approved', 'Only approved participants can receive results.')
      const same = eventRegs(ev.id).filter(
        (r) => r.status === 'Approved' && (reg.teamId ? r.teamId === reg.teamId : r.id === reg.id)
      )
      const result = p.clear
        ? null
        : {
            rank: num(p.rank, 1, ev.capacity),
            score: num(p.score),
            remarks: str(p.remarks || '', 'remarks', 400, 0),
          }
      check(
        !result || !eventRegs(ev.id).some((r) => !same.includes(r) && r.result?.rank === result.rank),
        'This rank is already taken. Clear it first.'
      )
      same.forEach((r) => {
        r.result = result
      })
      notify(
        same.map((r) => r.studentId),
        ev.name + ' results',
        result
          ? 'You placed #' + result.rank + ' with a score of ' + result.score + '.'
          : 'Your result is under review.',
        'Info'
      )
      return
    }
    case 'send': {
      const title = str(p.title, 'title', 100),
        message = str(p.message, 'message', 1500),
        type = oneOf(p.type, ['Info', 'Success', 'Warning', 'Error'])
      let to = null,
        audience = 'All students'
      if (p.studentId) {
        const s = find(db.students, p.studentId)
        to = [s.id]
        audience = s.name
      } else if (p.eventId) {
        audience = event().name
        to = eventRegs(p.eventId)
          .filter(isActive)
          .map((r) => r.studentId)
        check(to.length, 'This event has no participants.')
      }
      notify(to, title, message, type, audience)
      return
    }
    case 'bracket': {
      const ev = event()
      db.brackets = db.brackets.filter((b) => b.eventId !== ev.id)
      if (p.clear) return
      const ids = db.teams
        .filter(
          (t) => t.eventId === ev.id && members(t.id).filter((r) => r.status === 'Approved').length >= ev.min
        )
        .map((t) => t.id)
      check(ids.length >= 2 && ids.length <= 128, 'You need 2–128 teams with enough approved players.')
      const format = oneOf(p.format, ['Single elimination', 'Round robin'])
      check(format !== 'Round robin' || ids.length <= 32, 'Round robin supports up to 32 teams.')
      db.brackets.push({ eventId: ev.id, ...makeBracket(ids, format) })
      notify(
        eventRegs(ev.id)
          .filter(isActive)
          .map((r) => r.studentId),
        'Bracket published · ' + ev.name,
        'Open the event to see your matchups and follow the scores.',
        'Info',
        ev.name
      )
      return
    }
    case 'match': {
      const bracket = db.brackets.find((b) => b.eventId === p.eventId)
      const game = bracket?.rounds[p.round]?.[p.index],
        a = num(p.home),
        b = num(p.away)
      check(
        game?.home && game.away && game.home === p.teamA && game.away === p.teamB,
        'This match is not available.'
      )
      check(a !== b, 'Record a deciding score to break the tie.')
      matchScore(bracket, game, a, b)
      return
    }
    default:
      check(false, 'Action not supported.')
  }
}
