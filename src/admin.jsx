import React, { useState } from 'react'
import {
  ArrowUpRight,
  ArrowRight,
  Plus,
  Pencil,
  Trash2,
  Users,
  CalendarDays,
  LayoutDashboard,
  Ticket,
  GraduationCap,
  Trophy,
  ChartColumn,
  GitFork,
  Bell,
  Send,
} from 'lucide-react'
import {
  useApp,
  Heading,
  Metrics,
  Table,
  CSV,
  Dialog,
  SearchBox,
  Select,
  EventSelect,
  Tabs,
  Badge,
  Empty,
  img,
  dt,
  clock,
  matches,
  values,
  CollegeSelect,
} from './ui'
import { Teams, Leaderboard, InboxPage, Bracket } from './student'
import { art, colleges, categories, branches, statuses, stateOf, asIST } from '../shared'

const pages = [
  ['overview', 'Overview', LayoutDashboard, Overview],
  ['events', 'Manage events', CalendarDays, Manage],
  ['registrations', 'Registrations', Ticket, Registrations],
  ['students', 'Students', GraduationCap, Students],
  ['teams', 'Teams', Users, Teams],
  ['brackets', 'Brackets', GitFork, Draws],
  ['analytics', 'Analytics', ChartColumn, Analytics],
  ['leaderboard', 'Leaderboard', Trophy, Leaderboard],
  ['notifications', 'Notifications', Bell, Notifications],
]
const total = (regs, state) => regs.filter((r) => r.status === state).length
const perc = (a, b) => Math.round(b ? (a * 100) / b : 0) + '%'
const stats = (regs) => Object.fromEntries(statuses.map((s) => [s, total(regs, s)]))

export function Admin() {
  const { route, go, regs, demo } = useApp()
  const [, section] = route.split('/')
  const [key, , , Page] = pages.find(([id]) => id === section) || pages[0]
  return (
    <div className="workspace">
      <aside>
        <div className="eyebrow">{demo ? 'Admin demo' : 'Admin portal'}</div>
        <Select
          className="admin-switch"
          label="Admin section"
          value={key}
          set={(k) => go('admin/' + k)}
          options={pages.map(([id, title]) => [id, title])}
        />
        <div className="admin-links">
          {pages.map(([id, title, Icon]) => (
            <button key={id} aria-current={id === key ? 'page' : undefined} onClick={() => go('admin/' + id)}>
              <Icon />
              {title}
              {id === 'registrations' && <small>{total(regs, 'Pending')}</small>}
            </button>
          ))}
        </div>
      </aside>
      <div className="work" key={route}>
        <Page />
      </div>
    </div>
  )
}
function Overview() {
  const { regs, events, students, go, open, demo } = useApp()
  const pending = total(regs, 'Pending')
  return (
    <>
      <div className="banner" style={{ '--image': 'url(' + img('concert') + ')' }}>
        <div className="eyebrow">{demo ? 'Private demo' : 'FestFlow'} / Bengaluru</div>
        <h1>Event overview</h1>
        <p>
          {pending
            ? pending + ' registrations awaiting your review.'
            : 'All registration requests are up to date.'}
        </p>
        <div className="line wrapline">
          <button className="btn lime" onClick={() => go('admin/registrations//Pending')}>
            Review registrations <ArrowRight />
          </button>
          <button className="btn white" onClick={() => open('editor')}>
            <Plus />
            Add event
          </button>
        </div>
      </div>
      <Metrics
        items={{
          Events: events.length,
          Registrations: regs.length,
          Students: students.length,
          Colleges: new Set(students.map((s) => s.college)).size,
        }}
      />
      <div className="panel-grid">
        <Bars
          title="Registrations by category"
          rows={categories.map((c) => [
            c,
            regs.filter((r) => events.find((e) => e.id === r.eventId)?.category === c).length,
          ])}
        />
        <Bars title="Registration status" rows={Object.entries(stats(regs))} />
      </div>
      <div className="heading">
        <h3>Participation by event</h3>
        <button className="text-link" onClick={() => go('admin/analytics')}>
          Full analytics
        </button>
      </div>
      <Performance limit={5} />
    </>
  )
}
function Bars({ title, rows }) {
  const max = Math.max(1, ...rows.map((x) => x[1]))
  return (
    <section className="panel bars">
      <h3>{title}</h3>
      {rows.length ? (
        rows.map(([label, n]) => (
          <div className="bar" key={label}>
            <span>{label}</span>
            <div>
              <i style={{ width: perc(n, max) }} />
            </div>
            <b>{n}</b>
          </div>
        ))
      ) : (
        <p>No activity yet.</p>
      )}
    </section>
  )
}
function Performance({ limit }) {
  const { events, forEvent, go } = useApp()
  const rows = events.map((e) => [e, forEvent(e.id)]).sort((a, b) => b[1].length - a[1].length)
  return (
    <Table
      headers={['Event', 'Total', 'Approved', 'Pending', 'Capacity', 'Fill rate']}
      rows={rows.slice(0, limit || rows.length).map(([e, rs]) => [
        <button className="link" onClick={() => go('admin/registrations/' + e.id)}>
          {e.name}
        </button>,
        rs.length,
        total(rs, 'Approved'),
        total(rs, 'Pending'),
        e.capacity,
        perc(total(rs, 'Approved'), e.capacity),
      ])}
    />
  )
}
function Manage() {
  const { events, open, remaining, go, forEvent } = useApp()
  const [q, search] = useState(''),
    [state, setState] = useState('')
  return (
    <>
      <Heading title="Manage events" subtitle={events.length + ' events across all colleges'}>
        <button className="btn black" onClick={() => open('editor')}>
          <Plus />
          Add event
        </button>
      </Heading>
      <div className="toolbar">
        <SearchBox value={q} onChange={search} />
        <Select
          value={state}
          set={setState}
          placeholder="All statuses"
          options={['Upcoming', 'Ongoing', 'Completed', 'Cancelled']}
        />
      </div>
      <Table
        headers={['Event', 'Date', 'Approved', 'Status', 'Actions']}
        rows={events
          .filter(
            (e) => (!state || stateOf(e) === state) && matches(q, e.name, e.venue, e.category, e.college)
          )
          .map((e) => [
            <button className="tiny-event" onClick={() => open('detail', { id: e.id })}>
              <img src={img(e.art)} alt="" />
              <span>
                {e.name}
                <small>
                  {e.category} · {e.college}
                </small>
              </span>
            </button>,
            <>
              {dt(e.date)}
              <small>{clock(e.time)}</small>
            </>,
            <>
              {e.capacity - remaining(e)}/{e.capacity}
              <small>{forEvent(e.id).length} registered</small>
            </>,
            <Badge>{stateOf(e)}</Badge>,
            <div className="line actions">
              <button
                title="View participants"
                aria-label={'Participants for ' + e.name}
                onClick={() => go('admin/registrations/' + e.id)}
              >
                <Users />
              </button>
              <button title="Edit" aria-label={'Edit ' + e.name} onClick={() => open('editor', { id: e.id })}>
                <Pencil />
              </button>
              <button
                title="Delete"
                aria-label={'Delete ' + e.name}
                onClick={() => open('editor', { id: e.id, remove: true })}
              >
                <Trash2 />
              </button>
            </div>,
          ])}
      />
    </>
  )
}
export function Editor({ id, remove }) {
  const { event, act, close, busy } = useApp()
  const e = event(id) || {
    date: asIST(new Date(Date.now() + 86400000)).slice(0, 10),
    time: '10:00',
    capacity: 100,
    prize: 0,
    max: 1,
    min: 1,
    art: 'concert',
  }
  const [group, setGroup] = useState(e.max > 1),
    [cover, pick] = useState(e.art)
  async function submit(ev) {
    ev.preventDefault()
    const data = values(ev.currentTarget)
    if (
      await act(
        'event',
        { ...data, eventId: id, art: cover, ...(!group ? { min: 1, max: 1 } : {}) },
        id ? 'Event updated' : 'Event published'
      )
    )
      close()
  }
  if (remove)
    return (
      <Dialog label="Delete event">
        <div className="form">
          <h2>Delete {e.name}?</h2>
          <p>
            This removes all teams, registrations, results and brackets for this event. Participants will
            receive a cancellation notice. This can’t be undone.
          </p>
          <div className="line end">
            <button className="btn outline" onClick={close}>
              Cancel
            </button>
            <button
              className="btn danger"
              onClick={async () => {
                if (await act('delete', { eventId: id }, 'Event deleted')) close()
              }}
            >
              Delete event
            </button>
          </div>
        </div>
      </Dialog>
    )
  return (
    <Dialog label="Event editor" wide>
      <form className="form" onSubmit={submit}>
        <h2>{id ? 'Edit' : 'Add'} event</h2>
        <div className="two">
          <label>
            Event name
            <input required name="name" maxLength={60} defaultValue={e.name} />
          </label>
          <label>
            Category
            <Select required name="category" options={categories} defaultValue={e.category} />
          </label>
          <label className="span">
            Description
            <textarea name="description" required rows={3} maxLength="2500" defaultValue={e.description} />
          </label>
          <label>
            Host college
            <CollegeSelect name="college" required defaultValue={e.college} />
          </label>
          <label>
            Venue
            <input required name="venue" maxLength={90} defaultValue={e.venue} />
          </label>
          <label>
            Date
            <input type="date" name="date" required defaultValue={e.date} />
          </label>
          <label>
            Time (IST)
            <input type="time" name="time" required defaultValue={e.time} />
          </label>
          <label>
            Student capacity
            <input name="capacity" required type="number" min={1} max={100000} defaultValue={e.capacity} />
          </label>
          <label>
            Prize pool (₹)
            <input name="prize" required type="number" min={0} defaultValue={e.prize} />
          </label>
          <label>
            Status
            <Select
              name="status"
              options={['Upcoming', 'Ongoing', 'Completed', 'Cancelled']}
              defaultValue={e.status}
            />
          </label>
          <label>
            Entry format
            <Select
              value={group ? 'Team' : 'Individual'}
              set={(v) => setGroup(v === 'Team')}
              options={['Individual', 'Team']}
            />
          </label>
          {group && (
            <>
              <label>
                Minimum players
                <input name="min" type="number" min="1" required defaultValue={e.max > 1 ? e.min : 2} />
              </label>
              <label>
                Maximum players
                <input
                  type="number"
                  name="max"
                  required
                  min={2}
                  max={100}
                  defaultValue={e.max > 1 ? e.max : 4}
                />
              </label>
            </>
          )}
        </div>
        <div>
          <b>Event cover</b>
          <div className="covers">
            {art.map((k) => (
              <button
                key={k}
                type="button"
                aria-label={'Cover ' + k}
                aria-pressed={cover === k}
                onClick={() => pick(k)}
              >
                <img src={img(k)} alt="" />
              </button>
            ))}
          </div>
        </div>
        <label className="checkbox">
          <input type="checkbox" name="featured" defaultChecked={e.featured} />
          Feature on Discover
        </label>
        <button className="btn black" disabled={busy}>
          {id ? 'Save changes' : 'Publish event'} <ArrowUpRight />
        </button>
      </form>
    </Dialog>
  )
}
function Registrations() {
  const { regs, student, team, events, event, route, act, bracket } = useApp()
  const [, , key, tab] = route.split('/')
  const [q, search] = useState(''),
    [ev, setEv] = useState(key || ''),
    [state, setState] = useState(tab || 'All'),
    [approve, setApprove] = useState(false)
  const list = regs
    .filter((r) => {
      const s = student(r.studentId)
      return (
        (!ev || r.eventId === ev) &&
        matches(
          q,
          s.name,
          s.email,
          s.college,
          colleges[s.college],
          event(r.eventId).name,
          team(r.teamId)?.name
        )
      )
    })
    .sort((a, b) => b.created.localeCompare(a.created))
  const pending = list.filter((r) => r.status === 'Pending' && !bracket(r.eventId)).map((r) => r.id)
  const filtered = list.filter((r) => state === 'All' || r.status === state)
  const headers = ['Student', 'College', 'Event', 'Team', 'Registered', 'Status']
  const rows = filtered.map((r) => [
    student(r.studentId).name,
    student(r.studentId).college,
    event(r.eventId).name,
    team(r.teamId)?.name || 'Individual',
    dt(r.created),
    r.status,
  ])
  return (
    <>
      <Heading
        title="Registrations"
        subtitle={
          ev
            ? event(ev)?.name + ' · ' + list.length + ' participants'
            : 'Review requests and manage waitlists.'
        }
      >
        <CSV rows={[headers, ...rows]} name="registrations" />
      </Heading>
      <Metrics items={stats(list)} />
      <div className="toolbar">
        <SearchBox value={q} onChange={search} placeholder="Search participants..." />
        <EventSelect value={ev} set={setEv} events={events} />
        {!!pending.length && ['All', 'Pending'].includes(state) && (
          <button className="btn black" onClick={() => setApprove(true)}>
            Approve pending ({pending.length})
          </button>
        )}
      </div>
      <Tabs items={['All', ...statuses]} current={state} set={setState} />
      <Table
        headers={['Student', 'Event / Team', 'Registered', 'Status', 'Review']}
        rows={filtered.map((r, i) => {
          const review = (next) => act('review', { id: r.id, status: next }, 'Registration updated')
          const names = {
            Approved: r.status === 'Rejected' ? 'Reapprove' : 'Approve',
            Rejected: r.status === 'Approved' ? 'Revoke' : 'Reject',
            Pending: 'Reset',
            Waitlisted: 'Waitlist',
          }
          return [
            <>
              <b>{rows[i][0]}</b>
              <small>
                {rows[i][1]} · {student(r.studentId).email}
              </small>
            </>,
            <>
              {rows[i][2]}
              <small>{rows[i][3]}</small>
            </>,
            rows[i][4],
            <Badge>{r.status}</Badge>,
            r.result ? (
              'Result posted'
            ) : bracket(r.eventId) ? (
              'Bracket locked'
            ) : (
              <div className="review">
                {['Approved', 'Rejected', 'Waitlisted', 'Pending']
                  .filter((s) => r.status !== s)
                  .map((s) => (
                    <button key={s} onClick={() => review(s)}>
                      {names[s]}
                    </button>
                  ))}
              </div>
            ),
          ]
        })}
      />
      {approve && (
        <Dialog label="Bulk approval" onDismiss={() => setApprove(false)}>
          <div className="form">
            <h2>Approve {pending.length} requests?</h2>
            <p>
              All matching pending requests on unlocked rosters will be processed in registration order.
              Additional requests go on the waitlist once capacity is reached.
            </p>
            <button
              className="btn black"
              onClick={async () => {
                if (await act('bulk', { ids: pending }, 'Requests processed')) setApprove(false)
              }}
            >
              Confirm approval
            </button>
          </div>
        </Dialog>
      )}
    </>
  )
}
function Students() {
  const { students, regs } = useApp()
  const [q, search] = useState(''),
    [college, setCollege] = useState(''),
    [branch, setBranch] = useState(''),
    [sem, setSem] = useState('')
  const list = students.filter(
    (s) =>
      (!college || s.college === college) &&
      (!branch || s.branch === branch) &&
      (!sem || s.semester === +sem) &&
      matches(q, s.name, s.email, s.usn, s.phone, s.branch, s.college, colleges[s.college])
  )
  const rows = list.map((s) => [
    s.name,
    s.email,
    s.usn,
    s.phone,
    s.college,
    s.branch,
    s.semester,
    regs.filter((r) => r.studentId === s.id).length,
  ])
  const distinct = (k) => new Set(students.map((s) => s[k])).size
  return (
    <>
      <Heading title="Students" subtitle={list.length + ' students in this view'}>
        <CSV
          name="students"
          rows={[
            ['Student', 'Email', 'USN', 'Phone', 'College', 'Branch', 'Semester', 'Registrations'],
            ...rows,
          ]}
        />
      </Heading>
      <Metrics
        items={{
          Students: students.length,
          Colleges: distinct('college'),
          Branches: distinct('branch'),
          'Avg. registrations': (regs.length / (students.length || 1)).toFixed(1),
        }}
      />
      <div className="toolbar">
        <SearchBox placeholder="Name, email, ID or phone..." value={q} onChange={search} />
        <Select options={Object.keys(colleges)} value={college} set={setCollege} placeholder="All colleges" />
        <Select options={branches} value={branch} set={setBranch} placeholder="All branches" />
        <Select
          options={Array.from({ length: 8 }, (_, i) => [i + 1, 'Semester ' + (i + 1)])}
          value={sem}
          set={setSem}
          placeholder="All semesters"
        />
      </div>
      <Table
        headers={['Student', 'Student ID', 'Phone', 'College', 'Branch', 'Events']}
        rows={rows.map(([name, email, usn, phone, c, b, s, n]) => [
          <>
            <b>{name}</b>
            <small>{email}</small>
          </>,
          usn,
          phone || '—',
          c,
          b + ' · Sem ' + s,
          n,
        ])}
      />
    </>
  )
}
function Draws() {
  const { events, teams, bracket, members, act } = useApp()
  const list = events.filter((e) => e.max > 1)
  const [ev, setEv] = useState(list[0]?.id || ''),
    [format, setFormat] = useState('Single elimination'),
    [remove, ask] = useState(false)
  const draw = bracket(ev)
  const eligible = teams.filter(
    (t) => t.eventId === ev && total(members(t.id), 'Approved') >= list.find((e) => e.id === ev)?.min
  )
  return (
    <>
      <Heading
        title="Tournament brackets"
        subtitle="Only teams meeting the minimum approved roster size qualify."
      />
      <div className="panel">
        <div className="toolbar">
          <EventSelect
            value={ev}
            label="Team event"
            placeholder={null}
            set={(k) => {
              setEv(k)
              ask(false)
            }}
            events={list}
          />
          {!draw && (
            <Select
              value={format}
              label="Competition format"
              options={['Single elimination', 'Round robin']}
              set={setFormat}
            />
          )}
        </div>
        {draw ? (
          <>
            <p className="hint">
              Published on the event page. Removing a bracket clears all match scores and unlocks
              registrations.
            </p>
            <Bracket data={draw} edit />
            <button
              className="btn outline"
              onClick={async () => {
                if (!remove) ask(true)
                else if (await act('bracket', { eventId: ev, clear: true }, 'Bracket removed')) ask(false)
              }}
            >
              {remove ? 'Confirm removal' : 'Remove bracket'}
            </button>
          </>
        ) : (
          <>
            <p className="hint">
              {eligible.length} eligible teams
              {eligible.length ? ' · ' + eligible.map((t) => t.name).join(', ') : ''}
            </p>
            <p className="hint">
              Publishing locks registrations and rosters. You need at least two eligible teams.
            </p>
            <button
              className="btn black"
              disabled={eligible.length < 2}
              onClick={() => act('bracket', { eventId: ev, format }, 'Bracket published')}
            >
              Generate bracket <GitFork />
            </button>
          </>
        )}
      </div>
    </>
  )
}
function Analytics() {
  const { regs, events, students, forEvent, event, student } = useApp()
  const [tab, setTab] = useState('Participation')
  const rows = events
    .map((e) => {
      const rs = forEvent(e.id)
      return [
        e.name,
        e.category,
        rs.length,
        total(rs, 'Approved'),
        total(rs, 'Pending'),
        e.capacity,
        perc(total(rs, 'Approved'), e.capacity),
      ]
    })
    .sort((a, b) => b[2] - a[2])
  const campus = Object.keys(colleges)
    .map((c) => [c, regs.filter((r) => student(r.studentId)?.college === c).length])
    .sort((a, b) => b[1] - a[1])
  const dates = [...new Set(regs.map((r) => asIST(new Date(r.created)).slice(0, 10)))].sort()
  return (
    <>
      <Heading title="Analytics" subtitle="Participation and capacity across events.">
        <CSV
          name="analytics"
          rows={[['Event', 'Category', 'Total', 'Approved', 'Pending', 'Capacity', 'Fill rate'], ...rows]}
        />
      </Heading>
      <Metrics
        items={{
          'Average fill': perc(
            rows.reduce((n, r) => n + r[3] / r[5], 0),
            rows.length
          ),
          'Approval rate': perc(total(regs, 'Approved'), regs.length),
          'Top event': rows[0]?.[2] ? rows[0][0] : '—',
          'Top college': regs.length ? campus[0][0] : '—',
        }}
      />
      <Tabs current={tab} set={setTab} items={['Participation', 'By college', 'By category', 'Trend']} />
      {tab === 'Participation' ? (
        <Bars title="Registrations per event" rows={rows.map((r) => [r[0], r[2]])} />
      ) : tab === 'By college' ? (
        <div className="panel-grid">
          <Bars title="Registrations" rows={campus} />
          <Bars
            title="Students"
            rows={campus.map(([c]) => [c, students.filter((s) => s.college === c).length])}
          />
        </div>
      ) : tab === 'By category' ? (
        <Bars
          title="Registrations by category"
          rows={categories.map((c) => [c, regs.filter((r) => event(r.eventId).category === c).length])}
        />
      ) : (
        <Bars
          title="Registrations by day"
          rows={dates.map((date) => [
            dt(date),
            regs.filter((r) => asIST(new Date(r.created)).slice(0, 10) === date).length,
          ])}
        />
      )}
      <div className="heading">
        <h3>Event performance</h3>
      </div>
      <Performance />
    </>
  )
}
export function ResultEditor({ id }) {
  const { regs, student, team, act, close } = useApp()
  const r = regs.find((x) => x.id === id)
  if (!r) return null
  async function save(fields) {
    if (await act('result', { id, ...fields }, 'Leaderboard updated')) close()
  }
  return (
    <Dialog label="Edit result">
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault()
          save(values(e.currentTarget))
        }}
      >
        <h2>Event result</h2>
        <p>{team(r.teamId)?.name || student(r.studentId).name}</p>
        <div className="two">
          <label>
            Rank
            <input type="number" required name="rank" min={1} defaultValue={r.result?.rank} />
          </label>
          <label>
            Score
            <input type="number" required min={0} name="score" defaultValue={r.result?.score} />
          </label>
        </div>
        <label>
          Remarks
          <textarea name="remarks" rows="3" maxLength="400" defaultValue={r.result?.remarks} />
        </label>
        <button className="btn black">
          Publish result <Trophy />
        </button>
        {r.result && (
          <button type="button" className="text-link" onClick={() => save({ clear: true })}>
            Clear result
          </button>
        )}
      </form>
    </Dialog>
  )
}
const templates = [
  [
    'Registration reminder',
    'Registration closes soon. Open the event page to reserve your place.',
    'Warning',
  ],
  ['Event update', 'Please check the updated event schedule before you travel.', 'Info'],
  ['Results announced', 'Results are now available on the leaderboard.', 'Success'],
  ['Event cancelled', 'The event has been cancelled. Please check My events for details.', 'Error'],
  ['Venue change', 'The venue has changed. Check the event page for the new location.', 'Warning'],
  ['Congratulations', 'Congratulations on your performance! Check My events for your result.', 'Success'],
]
function Notifications() {
  const { act, students, events, notes, busy } = useApp()
  const [tab, setTab] = useState('Compose'),
    [to, setTo] = useState('All students'),
    [title, setTitle] = useState(''),
    [message, setMessage] = useState(''),
    [type, setType] = useState('Info')
  return (
    <>
      <Heading
        title="Notifications"
        subtitle={notes.length + ' sent · ' + notes.filter((n) => !n.to).length + ' broadcasts'}
      />
      <Tabs current={tab} set={setTab} items={['Compose', 'History']} />
      {tab === 'History' ? (
        <InboxPage history />
      ) : (
        <form
          className="panel stack"
          onSubmit={async (e) => {
            e.preventDefault()
            if (
              await act('send', { ...values(e.currentTarget), title, message, type }, 'Notification sent')
            ) {
              setTitle('')
              setMessage('')
              setTab('History')
            }
          }}
        >
          <h3>Quick templates</h3>
          <div className="line wrapline">
            {templates.map(([t, m, k]) => (
              <button
                type="button"
                key={t}
                className="btn small outline"
                onClick={() => {
                  setTitle(t)
                  setMessage(m)
                  setType(k)
                }}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="two">
            <label>
              Send to
              <Select options={['All students', 'Individual', 'By event']} value={to} set={setTo} />
            </label>
            <label>
              Type
              <Select value={type} set={setType} options={['Info', 'Success', 'Warning', 'Error']} />
            </label>
          </div>
          {to === 'Individual' ? (
            <label>
              Student
              <Select
                name="studentId"
                required
                options={students.map((s) => [s.id, s.name + ' · ' + s.usn])}
                placeholder="Choose student"
              />
            </label>
          ) : to === 'By event' ? (
            <label>
              Event
              <EventSelect name="eventId" required placeholder="Choose event" events={events} />
            </label>
          ) : null}
          <label>
            Title
            <input value={title} required maxLength={100} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <label>
            Message
            <textarea
              rows="5"
              required
              maxLength={1500}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </label>
          <div>
            <button disabled={busy} className="btn black">
              Send notification <Send />
            </button>
          </div>
        </form>
      )}
    </>
  )
}
