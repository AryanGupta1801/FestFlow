import React, { createContext, useContext, useEffect, useRef } from 'react'
import { Search, X, Inbox, ArrowUpRight, Bookmark, Download } from 'lucide-react'
import { colleges, stateOf, teamState } from '../shared'
export const Context = createContext()
export const useApp = () => useContext(Context)
export const img = (key) => '/images/' + key + '.webp'
export const initial = (name) =>
  name
    ?.split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
export const money = (n) => (n ? '₹' + n.toLocaleString('en-IN') : 'Free entry')
export const dt = (date, year = true) =>
  new Date(date).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: year ? 'numeric' : undefined,
    timeZone: 'Asia/Kolkata',
  })
export const clock = (time) =>
  new Date('2020-01-01T' + time).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
export const matches = (q, ...values) => values.join(' ').toLowerCase().includes(q.toLowerCase().trim())
export const values = (form) => Object.fromEntries(new FormData(form))
export const byDate = (a, b) => (a.date + a.time).localeCompare(b.date + b.time)
export function enrich(data) {
  const { events, students, teams, regs, me, brackets } = data
  const event = (id) => events.find((e) => e.id === id)
  const student = (id) => students.find((s) => s.id === id)
  const team = (id) => teams.find((t) => t.id === id)
  const forEvent = (id) => regs.filter((r) => r.eventId === id)
  const mine = regs.filter((r) => me && r.studentId === me.id)
  const own = (id) => mine.find((r) => r.eventId === id)
  const members = (id) => regs.filter((r) => r.teamId === id && r.status !== 'Rejected')
  const remaining = (e) => e.capacity - forEvent(e.id).filter((r) => r.status === 'Approved').length
  const status = (t) =>
    brackets.some((b) => b.eventId === t.eventId) ? 'Locked' : teamState(t, event(t.eventId), regs)
  const bracket = (id) => brackets.find((b) => b.eventId === id)
  return { event, student, team, forEvent, mine, own, members, remaining, status, bracket }
}
export function Logo() {
  return (
    <a
      href="#discover"
      aria-label="FestFlow home"
      className="logo"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
    >
      <img src="/brand.svg" alt="" />
      FestFlow
    </a>
  )
}
export function Spinner() {
  return (
    <div className="loader" aria-label="Loading">
      <span />
      <span />
      <span />
      <span />
      <span />
    </div>
  )
}
export function Dialog({ children, wide = false, label, onDismiss }) {
  const { close: hide, toast } = useApp(),
    ref = useRef(),
    close = onDismiss || hide
  useEffect(() => {
    const node = ref.current
    node.showModal()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      node.close()
      document.body.style.overflow = prev
    }
  }, [])
  return (
    <dialog
      aria-label={label}
      ref={ref}
      className={wide ? 'wide' : ''}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="dialog-inner">
        <button aria-label="Close" className="circle close" onClick={close}>
          <X />
        </button>
        {children}
        {toast && (
          <div role="status" className="toast">
            {toast}
          </div>
        )}
      </div>
    </dialog>
  )
}
export function Empty({ title = 'No matches', children }) {
  return (
    <div className="empty">
      <Inbox size={32} />
      <h3>{title}</h3>
      {children}
    </div>
  )
}
export function SearchBox({ value, onChange, placeholder = 'Search events...', className = '' }) {
  return (
    <div className={'search ' + className}>
      <Search size={19} />
      <input
        aria-label={placeholder.replace('...', '')}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {value && (
        <button aria-label="Clear search" onClick={() => onChange('')}>
          <X size={16} />
        </button>
      )}
    </div>
  )
}
export function Badge({ children }) {
  return <span className={'badge ' + children}>{children}</span>
}
export function Select({ options, value, set, placeholder, label, className = '', ...props }) {
  return (
    <select
      className={className}
      aria-label={label || placeholder}
      value={value}
      onChange={set ? (e) => set(e.target.value) : undefined}
      {...props}
    >
      {placeholder && <option value="">{placeholder}</option>}
      {options.map((item) =>
        Array.isArray(item) ? (
          <option key={item[0]} value={item[0]}>
            {item[1]}
          </option>
        ) : (
          <option key={item}>{item}</option>
        )
      )}
    </select>
  )
}
export function CollegeSelect(props) {
  return (
    <Select
      options={Object.entries(colleges).map(([key, name]) => [key, name + ' (' + key + ')'])}
      {...props}
    />
  )
}
export function EventSelect({ events, ...props }) {
  return <Select options={events.map((e) => [e.id, e.name])} placeholder="All events" {...props} />
}
export function Tabs({ items, current, set }) {
  return (
    <div className="tabs">
      {items.map((v) => (
        <button type="button" key={v} aria-pressed={current === v} onClick={() => set(v)}>
          {v}
        </button>
      ))}
    </div>
  )
}
export function Heading({ title, subtitle, children }) {
  return (
    <div className="heading">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {children}
    </div>
  )
}
export function Metrics({ items }) {
  return (
    <div className="metrics">
      {Object.entries(items).map(([key, val]) => (
        <div key={key}>
          <span>{key}</span>
          <strong>{val}</strong>
        </div>
      ))}
    </div>
  )
}
export function Table({ headers, rows, empty }) {
  if (!rows.length) return <Empty title={empty || 'No matching records'} />
  return (
    <div className="tablewrap">
      <table>
        <thead>
          <tr>
            {headers.map((h, i) => (
              <th key={i}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j} data-label={headers[j]}>
                  <div>{c}</div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
export function CSV({ rows, name }) {
  function download() {
    const csv = rows
      .map((row) =>
        row
          .map((x) => {
            let s = String(x ?? '')
            if (/^[\s]*[=+@-]/.test(s)) s = "'" + s
            return '"' + s.replaceAll('"', '""') + '"'
          })
          .join(',')
      )
      .join('\r\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }))
    a.download = name + '.csv'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 500)
  }
  return (
    <button className="btn outline" onClick={download}>
      <Download />
      Export CSV
    </button>
  )
}
export function Save({ event, light = false }) {
  const { me, admin, act, login } = useApp()
  if (admin) return null
  const saved = me?.saved.includes(event.id)
  return (
    <button
      aria-pressed={!!saved}
      aria-label={saved ? 'Remove from saved' : 'Save event'}
      className={'circle save ' + (light ? 'light ' : '') + (saved ? 'saved' : '')}
      onClick={() =>
        me
          ? act('save', { eventId: event.id }, saved ? 'Removed from saved' : 'Saved to My events')
          : login({ save: event.id })
      }
    >
      <Bookmark fill={saved ? 'currentColor' : 'none'} />
    </button>
  )
}
export function Card({ event: e, index = 0 }) {
  const { open, own, remaining } = useApp()
  const ref = useRef()
  useEffect(() => {
    const node = ref.current
    if (!('IntersectionObserver' in window)) return
    const ob = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        node.classList.add('seen')
        ob.disconnect()
      }
    })
    ob.observe(node)
    return () => ob.disconnect()
  }, [])
  const state = stateOf(e)
  return (
    <article className="event-card" ref={ref} style={{ '--delay': (index % 3) * 65 + 'ms' }}>
      <div className="poster">
        <img src={img(e.art)} alt="" loading={index < 3 ? 'eager' : 'lazy'} />
        <span className="category">{e.category}</span>
        <Save event={e} light />
      </div>
      <div className="card-info">
        <div className="event-date">
          {dt(e.date, false)} &nbsp;·&nbsp; {clock(e.time)}
        </div>
        <h3>
          <button onClick={() => open('detail', { id: e.id })}>
            {e.name}
            <ArrowUpRight />
          </button>
        </h3>
        <p>
          {e.venue} · {e.college}
        </p>
        <div className="card-tail">
          <span>
            {e.max > 1 ? 'Team of ' + (e.min === e.max ? e.min : e.min + '–' + e.max) : 'Individual'}
          </span>
          {own(e.id) ? (
            <Badge>{own(e.id).status}</Badge>
          ) : state !== 'Upcoming' ? (
            <Badge>{state}</Badge>
          ) : !remaining(e) ? (
            <Badge>Waitlist</Badge>
          ) : (
            <b>
              {money(e.prize)}
              {e.prize ? ' prize pool' : ''}
            </b>
          )}
        </div>
      </div>
    </article>
  )
}
export function Cards({ events, empty, children }) {
  if (!events.length) return <Empty title={empty || 'No events found'}>{children}</Empty>
  return (
    <div className="cards">
      {events.map((e, i) => (
        <Card key={e.id} index={i} event={e} />
      ))}
    </div>
  )
}
