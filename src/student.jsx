import React, { useState } from 'react'
import {
  GraduationCap,
  ShieldCheck,
  ArrowUpRight,
  ArrowRight,
  Trophy,
  Plus,
  ChevronDown,
  Eye,
  EyeOff,
  CheckCheck,
  Lock,
  Unlock,
  Crown,
  Pencil,
} from 'lucide-react'
import {
  useApp,
  Dialog,
  Heading,
  Select,
  Tabs,
  Badge,
  SearchBox,
  Table,
  Empty,
  Metrics,
  CollegeSelect,
  EventSelect,
  values,
  dt,
  byDate,
  img,
  clock,
  Cards,
} from './ui'
import { matches } from './ui'
import { colleges, branches, stateOf, points, statuses } from '../shared'

export function Auth({ mode, intent }) {
  const { act, go, open, tell, busy, close } = useApp()
  const [tab, setTab] = useState(mode),
    [shown, show] = useState(false)
  const signup = tab === 'signup',
    isAdmin = tab === 'admin'
  async function submit(e, demo) {
    e.preventDefault()
    const data = demo ? {} : values(e.currentTarget)
    if (signup && !demo && data.confirm !== data.password) return tell('Passwords must match.')
    const result = await act(demo ? 'demo' : signup ? 'signup' : 'login', { ...data, admin: isAdmin })
    if (!result) return
    if (isAdmin) return go('admin')
    if (intent?.save && result.events.some((e) => e.id === intent.save)) {
      if (!result.me.saved.includes(intent.save))
        await act('save', { eventId: intent.save }, 'Saved to My events')
      else tell('Already saved to My events')
      close()
    } else if (intent?.id && result.events.some((e) => e.id === intent.id)) open('detail', intent)
    else go(intent?.page || 'dashboard')
  }
  return (
    <Dialog label={signup ? 'Create account' : 'Sign in'} wide={signup}>
      <form key={tab} className="form auth" onSubmit={(e) => submit(e, false)}>
        <h2>{signup ? 'Create account' : 'Sign in'}</h2>
        {!signup && (
          <div className="role-select">
            <button className={!isAdmin ? 'selected' : ''} type="button" onClick={() => setTab('student')}>
              <GraduationCap />
              Student
            </button>
            <button className={isAdmin ? 'selected' : ''} type="button" onClick={() => setTab('admin')}>
              <ShieldCheck />
              Admin
            </button>
          </div>
        )}
        <div className={signup ? 'two' : 'stack'}>
          {signup && (
            <label>
              Full name
              <input
                name="name"
                required
                autoComplete="name"
                minLength="2"
                maxLength="65"
                placeholder="Your name"
              />
            </label>
          )}
          <label>
            Email address
            <input
              name="email"
              required
              autoComplete="email"
              type="email"
              placeholder={isAdmin ? 'Admin email' : 'you@college.edu'}
            />
          </label>
          <label>
            Password
            <span className="password">
              <input
                name="password"
                required
                minLength={signup ? 8 : 1}
                maxLength={256}
                autoComplete={signup ? 'new-password' : 'current-password'}
                type={shown ? 'text' : 'password'}
                placeholder={signup ? 'At least 8 characters' : 'Enter your password'}
              />
              <button
                type="button"
                aria-label={shown ? 'Hide password' : 'Show password'}
                onClick={() => show(!shown)}
              >
                {shown ? <EyeOff /> : <Eye />}
              </button>
            </span>
          </label>
          {signup && (
            <>
              <label>
                Confirm password
                <input
                  name="confirm"
                  type={shown ? 'text' : 'password'}
                  required
                  placeholder="Repeat password"
                  autoComplete="new-password"
                />
              </label>
              <label>
                Phone
                <input
                  type="tel"
                  name="phone"
                  required
                  placeholder="10-digit mobile number"
                  autoComplete="tel"
                />
              </label>
              <label>
                Student ID / USN
                <input
                  name="usn"
                  required
                  minLength="3"
                  maxLength="24"
                  placeholder="University seat number"
                />
              </label>
              <label className="span">
                College
                <CollegeSelect name="college" placeholder="Select college" required />
              </label>
              <label>
                Branch
                <Select name="branch" options={branches} required placeholder="Select branch" />
              </label>
              <label>
                Semester
                <Select
                  name="semester"
                  options={[1, 2, 3, 4, 5, 6, 7, 8]}
                  required
                  placeholder="Select semester"
                />
              </label>
            </>
          )}
        </div>
        {signup && (
          <small>
            Team rosters and rankings display your name and college. Contact details are visible to the
            organiser.
          </small>
        )}
        <button className="btn black" disabled={busy}>
          {signup ? 'Create account' : 'Sign in'} <ArrowRight />
        </button>
        {!isAdmin && (
          <div className="centered">
            {signup ? 'Already a member?' : 'New to FestFlow?'}{' '}
            <button type="button" className="text-link" onClick={() => setTab(signup ? 'student' : 'signup')}>
              {signup ? 'Sign in' : 'Create account'}
            </button>
          </div>
        )}
        {!signup && (
          <div className="demo-access">
            <button type="button" className="btn" disabled={busy} onClick={(e) => submit(e, true)}>
              Try {isAdmin ? 'admin' : 'student'} demo <ArrowUpRight />
            </button>
            <small>Explore both roles in a private demo. Switch roles from the account menu.</small>
          </div>
        )}
      </form>
    </Dialog>
  )
}

export function Dashboard() {
  const { me, events, go, mine, notes, own, event } = useApp()
  const upcoming = events.filter((e) => stateOf(e) === 'Upcoming').sort(byDate)
  const next = upcoming.find((e) => own(e.id)?.status === 'Approved')
  return (
    <>
      <div className="banner" style={{ '--image': 'url(' + img(next?.art || 'concert') + ')' }}>
        <div className="eyebrow">Student dashboard {me.sample ? ' / Demo' : ''}</div>
        <h1>Hi, {me.name.split(' ')[0]}</h1>
        <p>
          {colleges[me.college]} · {me.branch} · Semester {me.semester}
        </p>
        <button className="btn lime" onClick={() => go('discover')}>
          Discover events <ArrowUpRight />
        </button>
      </div>
      <Metrics
        items={{
          Registrations: mine.length,
          Approved: mine.filter((r) => r.status === 'Approved').length,
          'Upcoming events': upcoming.length,
          Completed: mine.filter((r) => stateOf(event(r.eventId)) === 'Completed').length,
        }}
      />
      <div className="panel-grid">
        <section className="panel">
          <div className="row">
            <h3>My schedule</h3>
            <button className="text-link" onClick={() => go('my-events')}>
              My events
            </button>
          </div>
          {next ? (
            upcoming
              .filter((e) => own(e.id)?.status === 'Approved')
              .slice(0, 3)
              .map((e) => <EventRow key={e.id} e={e} />)
          ) : (
            <p>No confirmed events coming up.</p>
          )}
        </section>
        <section className="panel">
          <div className="row">
            <h3>Latest updates</h3>
            <button className="text-link" onClick={() => go('notifications')}>
              Inbox
            </button>
          </div>
          {notes.length ? (
            notes.slice(0, 3).map((n) => (
              <button key={n.id} className="row list-row" onClick={() => go('notifications')}>
                <span>{n.title}</span>
                <small>{dt(n.created, false)}</small>
              </button>
            ))
          ) : (
            <p>No updates yet.</p>
          )}
        </section>
      </div>
      <div className="heading">
        <h2>Coming up</h2>
        <button onClick={() => go('discover')}>
          All events <ArrowRight />
        </button>
      </div>
      <Cards events={upcoming.slice(0, 3)} />
    </>
  )
}
function EventRow({ e }) {
  const { open, team, own } = useApp()
  const r = own(e.id)
  return (
    <button className="row list-row event-row" onClick={() => open('detail', { id: e.id })}>
      <img src={img(e.art)} alt="" />
      <span>
        <strong>{e.name}</strong>
        <small>
          {dt(e.date)} · {clock(e.time)} · {e.college}
        </small>
        {r && (
          <small>
            {team(r.teamId)?.name || 'Individual'} · Registered {dt(r.created, false)}
          </small>
        )}
      </span>
      {r && <Badge>{r.status}</Badge>}
      <ArrowUpRight />
    </button>
  )
}
export function MyEvents() {
  const { mine, event, me, go, events } = useApp()
  const [tab, setTab] = useState('Registrations'),
    [state, filter] = useState('')
  const regs = mine
    .filter((r) => !state || r.status === state)
    .sort((a, b) => byDate(event(a.eventId), event(b.eventId)))
  return (
    <>
      <Heading title="My events" subtitle="Track your registrations, results and saved events.">
        <button className="btn black" onClick={() => go('discover')}>
          Discover <ArrowUpRight />
        </button>
      </Heading>
      <Metrics
        items={Object.fromEntries(statuses.map((s) => [s, mine.filter((r) => r.status === s).length]))}
      />
      <div className="row wrapline">
        <Tabs items={['Registrations', 'Saved']} current={tab} set={setTab} />
        {tab === 'Registrations' && (
          <Select options={statuses} value={state} set={filter} placeholder="All statuses" />
        )}
      </div>
      {tab === 'Saved' ? (
        <Cards events={events.filter((e) => me.saved.includes(e.id))} empty="No saved events yet">
          <p>Tap a bookmark on Discover to save an event here.</p>
        </Cards>
      ) : regs.length ? (
        <div className="panel">
          {regs.map((r) => (
            <div key={r.id}>
              <EventRow e={event(r.eventId)} />
              {r.result && (
                <div className="notice">
                  <b>
                    Rank #{r.result.rank} · Score {r.result.score}
                  </b>{' '}
                  {r.result.remarks}
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <Empty title="No registrations here">
          <button className="btn black" onClick={() => go('discover')}>
            Browse events
          </button>
        </Empty>
      )}
    </>
  )
}
export function InboxPage({ history = false }) {
  const { me, notes, act } = useApp()
  const unread = notes.filter((n) => !me.read?.includes(n.id)).length
  return (
    <>
      {!history && (
        <Heading
          title="Notifications"
          subtitle={unread + ' unread · ' + notes.filter((n) => !n.to).length + ' broadcasts'}
        >
          <button className="btn black" disabled={!unread} onClick={() => act('read', {}, 'All caught up')}>
            <CheckCheck />
            Mark all read
          </button>
        </Heading>
      )}
      {notes.length ? (
        <div className="panel">
          {notes.map((n) => {
            const fresh = !history && !me.read.includes(n.id)
            return (
              <article className={'note ' + (fresh ? 'new' : '')} key={n.id}>
                <div className="row wrapline">
                  <div className="line">
                    <Badge>{n.type}</Badge>
                    <small>{history ? n.audience || 'All students' : n.to ? 'Personal' : 'Broadcast'}</small>
                  </div>
                  <small>{dt(n.created)}</small>
                </div>
                <h3>{n.title}</h3>
                <p>{n.message}</p>
                {fresh && (
                  <button className="text-link" onClick={() => act('read', { id: n.id })}>
                    Mark as read
                  </button>
                )}
              </article>
            )
          })}
        </div>
      ) : (
        <Empty title="No notifications yet" />
      )}
    </>
  )
}

export function Teams() {
  const { teams, events, me, admin, members, status, student, own, event, act, login, open, bracket } =
    useApp()
  const [q, search] = useState(''),
    [scope, setScope] = useState('All teams'),
    [ev, setEv] = useState(''),
    [state, setState] = useState(''),
    [sort, setSort] = useState('Name'),
    [expanded, expand] = useState(null),
    [create, setCreate] = useState(false)
  const types = events.filter((e) => e.max > 1)
  const available = types.filter((e) => stateOf(e) === 'Upcoming' && !own(e.id) && !bracket(e.id))
  const filtered = teams
    .filter(
      (t) =>
        (scope === 'All teams' || own(t.eventId)?.teamId === t.id) &&
        (!ev || t.eventId === ev) &&
        (!state || state === status(t)) &&
        matches(q, t.name, event(t.eventId).name, ...members(t.id).map((r) => student(r.studentId)?.name))
    )
    .sort((a, b) =>
      sort === 'Members'
        ? members(b.id).length - members(a.id).length
        : sort === 'Event'
          ? event(a.eventId).name.localeCompare(event(b.eventId).name)
          : sort === 'Status'
            ? status(a).localeCompare(status(b))
            : a.name.localeCompare(b.name)
    )
  function join(id, teamId) {
    const intent = { id, join: teamId || '', register: true, create: !teamId }
    setCreate(false)
    if (me) open('detail', intent)
    else login(intent)
  }
  return (
    <>
      <Heading
        title="Teams"
        subtitle={
          admin
            ? 'Review rosters, membership and team status.'
            : 'Find teammates or start a team for your next event.'
        }
      >
        {!admin && (
          <button className="btn black" onClick={() => setCreate(true)}>
            <Plus />
            Create team
          </button>
        )}
      </Heading>
      {admin ? (
        <Metrics
          items={{
            Teams: teams.length,
            Open: teams.filter((t) => status(t) === 'Open').length,
            Full: teams.filter((t) => status(t) === 'Full').length,
            Members: teams.reduce((n, t) => n + members(t.id).length, 0),
          }}
        />
      ) : (
        me && <Tabs items={['All teams', 'My teams']} current={scope} set={setScope} />
      )}
      <div className="toolbar">
        <SearchBox placeholder="Search teams or members..." value={q} onChange={search} />
        <EventSelect value={ev} set={setEv} events={types} />
        <Select
          options={['Open', 'Full', 'Locked']}
          value={state}
          set={setState}
          placeholder="All statuses"
        />
        <Select
          options={['Name', 'Event', 'Members', 'Status'].map((k) => [k, 'Sort by ' + k])}
          value={sort}
          set={setSort}
          label="Sort teams"
        />
      </div>
      {!filtered.length ? (
        <Empty title="No teams found" />
      ) : (
        <div className="team-grid">
          {filtered.map((t) => {
            const e = event(t.eventId),
              roster = members(t.id),
              mine = own(e.id)?.teamId === t.id,
              closed = bracket(e.id)
            return (
              <article className="team panel" key={t.id}>
                <div className="row">
                  <button className="tiny-event" onClick={() => open('detail', { id: e.id })}>
                    <img src={img(e.art)} alt="" />
                    {e.name}
                  </button>
                  <Badge>{closed ? 'Locked' : status(t)}</Badge>
                </div>
                <h3>{t.name}</h3>
                <p>
                  {roster.length}/{e.max} members · {roster.filter((r) => r.status === 'Approved').length}{' '}
                  approved
                </p>
                <div className="row wrapline">
                  <button
                    className="link"
                    aria-expanded={expanded === t.id}
                    onClick={() => expand(expanded === t.id ? null : t.id)}
                  >
                    Members <ChevronDown size={16} />
                  </button>
                  {admin ? (
                    <button
                      className="btn small outline"
                      disabled={!!closed}
                      onClick={() => act('lock', { id: t.id })}
                    >
                      {t.locked ? <Unlock /> : <Lock />}
                      {t.locked ? 'Unlock' : 'Lock'}
                    </button>
                  ) : mine ? (
                    <button className="btn small outline" onClick={() => open('detail', { id: e.id })}>
                      My entry
                    </button>
                  ) : own(e.id) ? (
                    <small>Registered</small>
                  ) : status(t) === 'Open' && !closed ? (
                    <button className="btn small black" onClick={() => join(e.id, t.id)}>
                      Join team
                    </button>
                  ) : null}
                </div>
                {expanded === t.id && (
                  <div>
                    {roster.map((r) => (
                      <div key={r.studentId} className="row member">
                        <span>
                          {student(r.studentId)?.name} {r.studentId === t.leader && <Crown size={15} />}
                          <small>{student(r.studentId)?.college}</small>
                        </span>
                        <Badge>{r.status}</Badge>
                      </div>
                    ))}
                    {!roster.length && <p>No active members.</p>}
                  </div>
                )}
              </article>
            )
          })}
        </div>
      )}
      {create && (
        <Dialog onDismiss={() => setCreate(false)} label="Create team">
          <div className="form">
            <h2>Create team</h2>
            <p>Choose an event to register as team leader.</p>
            {available.length ? (
              available.map((e) => (
                <button key={e.id} className="row list-row" onClick={() => join(e.id)}>
                  <span>
                    {e.name}
                    <small>
                      {e.min}–{e.max} members
                    </small>
                  </span>
                  <ArrowUpRight />
                </button>
              ))
            ) : (
              <p>No team events available for registration.</p>
            )}
          </div>
        </Dialog>
      )}
    </>
  )
}

export function Leaderboard() {
  const { students, regs, admin, route, open, student, team, events } = useApp()
  const [, section, key] = route.split('/')
  const [tab, setTab] = useState(section === 'results' ? 'Event results' : 'Colleges')
  const [ev, setEv] = useState(
    key || events.find((e) => regs.some((r) => r.eventId === e.id && r.result))?.id || events[0]?.id || ''
  )
  const [q, search] = useState('')
  const byCollege = tab === 'Colleges'
  const list = byCollege ? Object.entries(colleges).map(([id, name]) => ({ id, name })) : students
  const valid = regs.filter((r) => r.status === 'Approved')
  const standings = list
    .map((s) => {
      const people = byCollege ? students.filter((p) => p.college === s.id) : [s]
      const records = valid.filter((r) => people.some((p) => p.id === r.studentId))
      return {
        ...s,
        count: people.length,
        events: new Set(records.map((r) => r.eventId)).size,
        won: records.filter((r) => points(r.result?.rank)).length,
        points: records.reduce((n, r) => n + points(r.result?.rank), 0),
      }
    })
    .filter((s) => s.events > 0)
    .sort(
      (a, b) => b.points - a.points || b.won - a.won || b.events - a.events || a.name.localeCompare(b.name)
    )
  const results = valid
    .filter((r) => r.eventId === ev && (admin || r.result))
    .filter((r, i, a) => !r.teamId || a.findIndex((s) => s.teamId === r.teamId) === i)
    .sort((a, b) => (a.result?.rank || Infinity) - (b.result?.rank || Infinity))
  return (
    <>
      <Heading
        title="Leaderboard"
        subtitle="Each podium finish earns 5, 3 or 1 point for the student and their college."
      />
      <Tabs
        current={tab}
        set={(t) => {
          setTab(t)
          search('')
        }}
        items={['Colleges', 'Students', 'Event results']}
      />
      {tab === 'Event results' ? (
        <>
          <div className="toolbar">
            <EventSelect placeholder={null} label="Event results" events={events} value={ev} set={setEv} />
          </div>
          {admin && (
            <p className="hint">
              Results publish immediately. A team result applies to all approved members.
            </p>
          )}
          <Table
            headers={['Place', 'Participant', 'College', 'Score', 'Points', ...(admin ? ['Result'] : [])]}
            rows={results.map((r) => [
              r.result ? '#' + r.result.rank : '—',
              <b>{team(r.teamId)?.name || student(r.studentId)?.name}</b>,
              r.teamId
                ? [
                    ...new Set(
                      valid.filter((x) => x.teamId === r.teamId).map((x) => student(x.studentId)?.college)
                    ),
                  ].join(', ')
                : student(r.studentId)?.college,
              r.result?.score ?? '—',
              points(r.result?.rank),
              ...(admin
                ? [
                    <button className="btn small outline" onClick={() => open('result', { id: r.id })}>
                      <Pencil />
                      {r.result ? 'Edit' : 'Add result'}
                    </button>,
                  ]
                : []),
            ])}
            empty={admin ? 'No approved participants yet' : 'Results haven’t been posted yet'}
          />
        </>
      ) : (
        <>
          <div className="podium">
            {standings.slice(0, 3).map((s, i) => (
              <div key={s.id}>
                <div className="row">
                  <span>0{i + 1}</span>
                  <Trophy />
                </div>
                <h3>{s.name}</h3>
                <p>
                  {s.points} points · {s.events} events
                </p>
              </div>
            ))}
          </div>
          <div className="toolbar">
            <SearchBox
              value={q}
              onChange={search}
              placeholder={byCollege ? 'Search colleges...' : 'Search students...'}
            />
          </div>
          <Table
            headers={[
              'Rank',
              byCollege ? 'College' : 'Student',
              byCollege ? 'Students' : 'College',
              'Events',
              'Podiums',
              'Points',
            ]}
            rows={standings
              .map((s, i) => [
                i + 1,
                <strong>{s.name}</strong>,
                byCollege ? s.count : s.college,
                s.events,
                s.won,
                <strong>{s.points}</strong>,
              ])
              .filter((r, i) => matches(q, standings[i].name, standings[i].id, standings[i].college))}
          />
        </>
      )}
    </>
  )
}
export function Bracket({ data, edit = false }) {
  const { team, act } = useApp()
  const names = (key) => team(key)?.name || 'To be decided'
  const knockout = data.format === 'Single elimination'
  const all = data.rounds.flat()
  const finished = all.every((g) => g.winner)
  const rank = [...new Set(all.flatMap((g) => [g.home, g.away]))]
    .map((key) => ({ key, wins: all.filter((g) => g.winner === key).length }))
    .sort((a, b) => b.wins - a.wins)
  return (
    <div className="bracket">
      <h3>{data.format}</h3>
      {finished && (
        <div className="notice">
          <Trophy />{' '}
          {knockout
            ? names(all.at(-1).winner)
            : rank
                .filter((r) => r.wins === rank[0].wins)
                .map((r) => names(r.key))
                .join(' & ')}{' '}
          · Winner
        </div>
      )}
      {!knockout && (
        <div className="line wrapline">
          {rank.map((r) => (
            <Badge key={r.key}>{names(r.key) + ' · ' + r.wins + ' wins'}</Badge>
          ))}
        </div>
      )}
      <div className="rounds">
        {data.rounds.map((round, i) => (
          <div className="round" key={i}>
            <b>{knockout && i === data.rounds.length - 1 ? 'Final' : 'Round ' + (i + 1)}</b>
            {round.map((g, j) => (
              <form
                className="match"
                key={j + ':' + g.home + ':' + g.away + ':' + g.scores}
                onSubmit={(e) => {
                  e.preventDefault()
                  act(
                    'match',
                    {
                      ...values(e.currentTarget),
                      eventId: data.eventId,
                      round: i,
                      index: j,
                      teamA: g.home,
                      teamB: g.away,
                    },
                    'Score saved'
                  )
                }}
              >
                {['home', 'away'].map((k, n) => (
                  <div className="row" key={k}>
                    <span className={g[k] && g.winner === g[k] ? 'winner' : ''}>
                      {!i && !g[k] ? 'Bye' : names(g[k])}
                    </span>
                    {edit && g.home && g.away ? (
                      <input
                        required
                        min={0}
                        aria-label={names(g[k]) + ' score'}
                        name={k}
                        type="number"
                        defaultValue={g.scores?.[n]}
                      />
                    ) : (
                      <b>{g.scores?.[n]}</b>
                    )}
                  </div>
                ))}
                {edit && g.home && g.away && (
                  <button className="text-link">{g.scores ? 'Update' : 'Save'} score</button>
                )}
              </form>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
