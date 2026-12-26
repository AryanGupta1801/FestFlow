import React, { useState, useRef, useEffect } from 'react'
import {
  ArrowUpRight,
  ArrowLeft,
  ArrowRight,
  MapPin,
  CalendarDays,
  Clock3,
  SlidersHorizontal,
  LayoutGrid,
  CodeXml,
  Drama,
  Basketball,
  BookOpen,
  Gamepad2,
  Users,
  Trophy,
  Check,
} from 'lucide-react'
import {
  useApp,
  Save,
  byDate,
  Dialog,
  dt,
  img,
  clock,
  money,
  matches,
  SearchBox,
  Cards,
  Select,
  Tabs,
  Badge,
  CollegeSelect,
  values,
} from './ui'
import { colleges, stateOf } from '../shared'
import { Bracket } from './student'

const pad = (n) => String(n).padStart(2, '0')
function Hero({ slides }) {
  const { open } = useApp()
  const [index, setIndex] = useState(0)
  const hero = useRef(),
    touch = useRef()
  useEffect(() => {
    const node = hero.current
    if (!node || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let frame
    function move() {
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = null
        node.style.setProperty('--parallax', Math.min(scrollY, 800) * 0.2 + 'px')
      })
    }
    move()
    window.addEventListener('scroll', move, { passive: true })
    return () => {
      window.removeEventListener('scroll', move)
      cancelAnimationFrame(frame)
    }
  }, [!!slides.length])
  if (!slides.length) return null
  const n = slides.length,
    i = index % n,
    e = slides[i]
  function step(j) {
    setIndex((j + n) % n)
  }
  const long = e.name.length > 13
  return (
    <section
      aria-label="Featured events"
      ref={hero}
      className="hero"
      onTouchStart={(ev) => {
        touch.current = ev.touches[0]
      }}
      onTouchEnd={(ev) => {
        if (!touch.current) return
        const dx = touch.current.clientX - ev.changedTouches[0].clientX
        if (
          Math.abs(dx) > 55 &&
          Math.abs(dx) > Math.abs(touch.current.clientY - ev.changedTouches[0].clientY)
        )
          step(i + Math.sign(dx))
      }}
    >
      <div className="hero-art">
        {slides.map((s, j) => (
          <img
            key={s.id}
            className={(j === i ? 'current ' : '') + s.art}
            src={img(s.art)}
            fetchPriority={!j ? 'high' : 'auto'}
            alt=""
          />
        ))}
      </div>
      <div className="shade" />
      <div className="wrap stage">
        <div key={e.id} className="hero-copy" aria-live="polite">
          <div className="eyebrow">
            <span className="wave">
              {[9, 18, 12, 22, 14, 8].map((h, k) => (
                <i key={k} style={{ height: h, animationDelay: -k * 0.19 + 's' }} />
              ))}
            </span>{' '}
            Featured event
          </div>
          <h1
            className={long ? 'long' : ''}
            style={
              long ? { '--length': Math.max(3.4, Math.min(7.2, 100 / e.name.length)) + 'vw' } : undefined
            }
          >
            {e.name}
            {!long && (
              <svg aria-hidden="true" className="swash" viewBox="0 0 340 40" preserveAspectRatio="none">
                <path
                  d="M5 31Q151 -2 333 10 Q205 10 89 33"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pathLength="1"
                  fill="none"
                />
              </svg>
            )}
          </h1>
          <div className="meta">
            <span>
              <CalendarDays />
              {dt(e.date)}
            </span>
            <span>
              <Clock3 />
              {clock(e.time)}
            </span>
            <span>
              <MapPin />
              {colleges[e.college].length > 26 ? e.college : colleges[e.college]}
            </span>
          </div>
          <div className="line">
            <button className="btn lime primary" onClick={() => open('detail', { id: e.id })}>
              View event <ArrowUpRight />
            </button>
            <Save event={e} />
          </div>
        </div>
        {n > 1 && (
          <div className="slide-controls">
            <div className="pager">
              <b>{pad(i + 1)}</b>
              <div>
                {slides.map((s, j) => (
                  <button
                    key={s.id}
                    aria-label={'Show ' + s.name}
                    aria-pressed={i === j}
                    onClick={() => step(j)}
                  />
                ))}
              </div>
              {pad(n)}
            </div>
            <div className="line">
              <button aria-label="Previous event" className="circle" onClick={() => step(i - 1)}>
                <ArrowLeft />
              </button>
              <button aria-label="Next event" className="circle" onClick={() => step(i + 1)}>
                <ArrowRight />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
const chips = [
  ['All events', LayoutGrid],
  ['Technical', CodeXml],
  ['Cultural', Drama],
  ['Sports', Basketball],
  ['Literary', BookOpen],
  ['Gaming', Gamepad2],
]
const defaults = { format: '', college: '', state: 'Upcoming', order: 'Soonest first', date: '' }
export function Discover() {
  const { events } = useApp()
  const [q, search] = useState(''),
    [filter, setFilter] = useState(defaults),
    [show, setShow] = useState(false),
    [cat, setCat] = useState('All events')
  const active = Object.keys(defaults).filter((k) => filter[k] !== defaults[k]).length
  const upcoming = events.filter((e) => stateOf(e) === 'Upcoming')
  const featured = upcoming.filter((e) => e.featured)
  const displayed = events
    .filter(
      (e) =>
        (cat === 'All events' || e.category === cat) &&
        matches(q, e.name, e.venue, e.college, colleges[e.college], e.category) &&
        (!filter.college || e.college === filter.college) &&
        (!filter.state || stateOf(e) === filter.state) &&
        (!filter.date || e.date === filter.date) &&
        (!filter.format || (filter.format === 'Team') === e.max > 1)
    )
    .sort(
      filter.order === 'Highest prize'
        ? (a, b) => b.prize - a.prize
        : filter.order === 'Name'
          ? (a, b) => a.name.localeCompare(b.name)
          : byDate
    )
  return (
    <>
      <Hero slides={(featured.length ? featured : upcoming).slice(0, 6)} />
      <section className="wrap explore">
        <div className="explore-head">
          <h2>Explore events</h2>
          <div className="line">
            <SearchBox value={q} onChange={search} />
            <button onClick={() => setShow(true)} className={'btn filter ' + (active ? 'active' : '')}>
              <SlidersHorizontal />
              Filters{active ? ' · ' + active : ''}
            </button>
          </div>
        </div>
        <div className="chips">
          {chips.map(([c, Icon]) => (
            <button key={c} aria-pressed={c === cat} onClick={() => setCat(c)}>
              <Icon />
              {c}
            </button>
          ))}
        </div>
        <Cards
          events={displayed}
          empty={events.length ? 'No events match your search' : 'No events scheduled'}
        >
          {!!events.length && (
            <button
              className="btn outline"
              onClick={() => {
                setCat('All events')
                search('')
                setFilter(defaults)
              }}
            >
              Clear all filters
            </button>
          )}
        </Cards>
      </section>
      {show && <Filters filter={filter} apply={setFilter} dismiss={() => setShow(false)} />}
    </>
  )
}
function Filters({ filter, apply, dismiss }) {
  return (
    <Dialog label="Event filters" onDismiss={dismiss}>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault()
          apply(values(e.currentTarget))
          dismiss()
        }}
      >
        <h2>Filters</h2>
        <label>
          Status
          <Select
            name="state"
            defaultValue={filter.state}
            options={['Upcoming', 'Ongoing', 'Completed', 'Cancelled']}
            placeholder="All dates and statuses"
          />
        </label>
        <label>
          Event date
          <input name="date" type="date" defaultValue={filter.date} />
        </label>
        <label>
          College
          <CollegeSelect name="college" defaultValue={filter.college} placeholder="All colleges" />
        </label>
        <div className="two">
          <label>
            Format
            <Select
              name="format"
              options={['Individual', 'Team']}
              placeholder="All formats"
              defaultValue={filter.format}
            />
          </label>
          <label>
            Sort by
            <Select
              name="order"
              options={['Soonest first', 'Highest prize', 'Name']}
              defaultValue={filter.order}
            />
          </label>
        </div>
        <div className="line end">
          <button
            type="button"
            className="btn outline"
            onClick={() => {
              apply(defaults)
              dismiss()
            }}
          >
            Reset filters
          </button>
          <button className="btn black">Apply filters</button>
        </div>
      </form>
    </Dialog>
  )
}
export function EventDetail({ id, join = '', register = false, create = false }) {
  const { event, own, remaining, bracket, admin, me, login, act, tell, teams, status, go, close, busy } =
    useApp()
  const e = event(id),
    r = own(id),
    full = !remaining(e),
    group = e.max > 1
  const choices = teams.filter((t) => t.eventId === id && status(t) === 'Open')
  const [form, start] = useState(register),
    [mode, setMode] = useState(!create && (join || choices.length) ? 'Join team' : 'Create team'),
    [confirm, ask] = useState(false)
  const upcoming = stateOf(e) === 'Upcoming',
    draw = bracket(id)
  async function submit(ev) {
    ev.preventDefault()
    const result = await act('register', { eventId: id, ...values(ev.currentTarget) })
    if (result) {
      start(false)
      tell(
        'Registration submitted · ' +
          result.regs.find((a) => a.studentId === me.id && a.eventId === id)?.status
      )
    }
  }
  return (
    <Dialog label={e.name} wide={!!draw}>
      <img className="detail-cover" src={img(e.art)} alt="" />
      <div className="form detail">
        <div className="line">
          <Badge>{e.category}</Badge>
          <Badge>{stateOf(e)}</Badge>
          {r && <Badge>{r.status}</Badge>}
        </div>
        <h2>{e.name}</h2>
        <div className="details">
          <span>
            <CalendarDays />
            {dt(e.date)} · {clock(e.time)} IST
          </span>
          <span>
            <MapPin />
            {e.venue}, {colleges[e.college]}
          </span>
          <span>
            <Users />
            {group ? 'Teams of ' + e.min + (e.max !== e.min ? '–' + e.max : '') : 'Individual entry'} ·{' '}
            {remaining(e)} of {e.capacity} spots left
          </span>
          {e.prize > 0 && (
            <span>
              <Trophy />
              {money(e.prize)} prize pool
            </span>
          )}
        </div>
        <p>{e.description}</p>
        {draw && <Bracket data={draw} />}
        {admin ? (
          <button className="btn black" onClick={() => go('admin/registrations/' + e.id)}>
            Manage registrations <ArrowRight />
          </button>
        ) : r ? (
          <>
            <p>
              {r.status === 'Pending'
                ? 'Your place is awaiting organiser approval.'
                : r.status === 'Approved'
                  ? 'Your registration is confirmed.'
                  : r.status === 'Waitlisted'
                    ? 'You’re on the waitlist. Watch your notifications for updates.'
                    : 'Your registration was declined.'}
            </p>
            {r.result && (
              <div className="notice">
                Rank #{r.result.rank} · Score {r.result.score} &nbsp; {r.result.remarks}
              </div>
            )}
            <div className="line wrapline">
              <button className="btn black" onClick={() => go('my-events')}>
                My events <ArrowRight />
              </button>
              {upcoming && !draw && !r.result && r.status !== 'Rejected' && (
                <button
                  className="btn outline"
                  onClick={async () => {
                    if (!confirm) ask(true)
                    else if (await act('withdraw', { id: r.id }, 'Registration withdrawn')) close()
                  }}
                >
                  {confirm ? 'Confirm withdrawal' : 'Withdraw'}
                </button>
              )}
            </div>
          </>
        ) : upcoming && !draw ? (
          form && me ? (
            <form onSubmit={submit} className="stack">
              {group ? (
                <>
                  <Tabs items={['Join team', 'Create team']} current={mode} set={setMode} />
                  {mode === 'Create team' ? (
                    <label>
                      New team name
                      <input
                        name="teamName"
                        required
                        minLength="2"
                        maxLength="40"
                        placeholder="Enter a team name"
                      />
                    </label>
                  ) : choices.length ? (
                    <label>
                      Open teams
                      <Select
                        name="teamId"
                        required
                        placeholder="Choose a team"
                        defaultValue={join}
                        options={choices.map((t) => [t.id, t.name])}
                      />
                    </label>
                  ) : (
                    <p>There are no open teams. Create one to get started.</p>
                  )}
                </>
              ) : (
                <p>
                  Register as <b>{me.name}</b> from {me.college}?
                </p>
              )}
              <div className="line">
                <button
                  className="btn black"
                  disabled={busy || (group && mode === 'Join team' && !choices.length)}
                >
                  {full ? 'Join waitlist' : 'Confirm registration'} <Check />
                </button>
                <button type="button" onClick={() => start(false)} className="btn outline">
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <div className="line">
              <button
                className="btn black"
                onClick={() => (me ? start(true) : login({ id, register: true, join }))}
              >
                {full ? 'Join waitlist' : 'Register now'} <ArrowUpRight />
              </button>
              <Save event={e} light />
            </div>
          )
        ) : draw ? (
          <p>Registration closed when the bracket was published.</p>
        ) : stateOf(e) === 'Cancelled' ? (
          <p>This event was cancelled.</p>
        ) : (
          <button className="btn outline" onClick={() => go('leaderboard/results/' + id)}>
            View results <ArrowRight />
          </button>
        )}
      </div>
    </Dialog>
  )
}
