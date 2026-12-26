import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowUpRight,
  ChevronDown,
  Menu,
  X,
  MapPin,
  Bell,
  ArrowUp,
  LogOut,
  Repeat2,
  LayoutDashboard,
  Ticket,
  Users,
  Trophy,
  Compass,
  ShieldCheck,
  GraduationCap,
} from 'lucide-react'
import { Context, useApp, Logo, Spinner, initial, enrich, Dialog } from './ui'
import { Discover, EventDetail } from './discover'
import { Auth, MyEvents, Teams, Leaderboard, InboxPage, Dashboard } from './student'
import { Admin, Editor, ResultEditor } from './admin'
import '@fontsource/anton/latin-400.css'
import './styles.css'

async function call(action, payload = {}) {
  const res = await fetch(
    '/api/app',
    action
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-FestFlow': '1' },
          body: JSON.stringify({ ...payload, action }),
        }
      : { cache: 'no-store' }
  )
  const data = await res.json()
  if (!res.ok) throw new Error(data.error)
  return data
}
const home = () => location.hash.slice(1) || 'discover'
function App() {
  const [data, setData] = useState(null),
    [error, setError] = useState(''),
    [route, setRoute] = useState(home),
    [modal, setModal] = useState(null),
    [toast, setToast] = useState(''),
    [busy, setBusy] = useState(false)
  const serial = useRef(0),
    working = useRef(false),
    timer = useRef()
  function tell(message) {
    setToast(message)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setToast(''), 3300)
  }
  async function load() {
    if (working.current) return
    const run = ++serial.current
    try {
      const fresh = await call()
      if (serial.current === run) {
        setData(fresh)
        setError('')
      }
    } catch (e) {
      if (serial.current === run) setError(e.message)
    }
  }
  function close() {
    setModal(null)
  }
  const open = (type, props = {}) => setModal({ type, ...props })
  const login = (intent, mode = 'student') => open('auth', { mode, intent })
  function go(page) {
    close()
    if (page === home()) window.scrollTo(0, 0)
    else location.hash = page
  }
  async function act(action, params = {}, message = '') {
    if (working.current) return
    working.current = true
    setBusy(true)
    serial.current++
    try {
      let state = await call(action, params)
      if (state.signedOut) state = await call()
      setData(state)
      setError('')
      if (message) tell(message)
      return state
    } catch (e) {
      tell(e.message)
      return null
    } finally {
      setBusy(false)
      working.current = false
    }
  }
  useEffect(() => {
    load()
    const hash = () => {
      setRoute(home())
      close()
      window.scrollTo(0, 0)
    }
    const refresh = () => {
      if (document.visibilityState === 'visible') load()
    }
    window.addEventListener('hashchange', hash)
    window.addEventListener('focus', refresh)
    const poll = setInterval(refresh, 25000)
    return () => {
      clearInterval(poll)
      window.removeEventListener('hashchange', hash)
      window.removeEventListener('focus', refresh)
    }
  }, [])
  useEffect(() => {
    document.title =
      'FestFlow — ' +
      (route === 'discover'
        ? 'Bengaluru College Events'
        : route
            .split('/')
            .map((s) => s[0]?.toUpperCase() + s.slice(1))
            .join(' · '))
  }, [route])
  if (!data)
    return (
      <div className="boot">
        <Logo />
        {error ? (
          <>
            <p>Couldn’t load events.</p>
            <button className="btn lime" onClick={load}>
              Retry
            </button>
          </>
        ) : (
          <Spinner />
        )}
      </div>
    )
  const { admin, me } = data
  const page = route === 'demo' ? 'discover' : route.split('/')[0]
  const content =
    page === 'admin' && admin ? (
      <Admin />
    ) : page === 'teams' ? (
      <Teams />
    ) : page === 'leaderboard' ? (
      <Leaderboard />
    ) : page === 'notifications' && me ? (
      <InboxPage />
    ) : page === 'dashboard' && me && !admin ? (
      <Dashboard />
    ) : page === 'my-events' && me && !admin ? (
      <MyEvents />
    ) : page === 'discover' ? (
      <Discover />
    ) : (
      <Gate />
    )
  const dialog =
    route === 'demo' ? (
      <DemoPicker />
    ) : modal?.type === 'auth' ? (
      <Auth {...modal} />
    ) : modal?.type === 'detail' && data.events.some((e) => e.id === modal.id) ? (
      <EventDetail {...modal} />
    ) : modal?.type === 'editor' && admin ? (
      <Editor {...modal} />
    ) : modal?.type === 'result' && admin ? (
      <ResultEditor {...modal} />
    ) : null
  return (
    <Context.Provider
      value={{ ...data, ...enrich(data), busy, go, route, page, open, close, act, tell, login, modal, toast }}
    >
      <Header />
      {busy && <div className="pending-line" />}
      <main key={page} className={page === 'discover' ? '' : 'inner-page wrap'}>
        {content}
      </main>
      <footer>
        <div className="wrap">
          <Logo />
          <span>College events in Bengaluru</span>
          <button onClick={() => (admin ? go('admin') : login(null, 'admin'))}>
            Admin portal <ArrowUpRight />
          </button>
          <button
            aria-label="Back to top"
            className="circle"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            <ArrowUp />
          </button>
        </div>
      </footer>
      {dialog}
      {!dialog && toast && (
        <div role="status" className="toast">
          {toast}
        </div>
      )}
      {error && (
        <button className="offline" onClick={load}>
          Connection lost · Retry
        </button>
      )}
    </Context.Provider>
  )
}
function DemoPicker() {
  const { me, admin, demo, act, go, busy } = useApp()
  const dismiss = () => go('discover')
  async function start(asAdmin) {
    if ((demo && admin === asAdmin) || (await act('demo', { admin: asAdmin }))) {
      go(asAdmin ? 'admin' : 'dashboard')
    }
  }
  return (
    <Dialog label="Try FestFlow" onDismiss={dismiss}>
      <div className="form">
        <h2>Try FestFlow</h2>
        {me && !demo ? (
          <>
            <p>You're signed in to your account. Sign out before starting a private demo.</p>
            <button className="btn black" disabled={busy} onClick={() => act('logout')}>
              Sign out
            </button>
          </>
        ) : (
          <>
            <p>
              Choose a role to explore a private copy of the festival. Switch roles from the account menu to
              see the same changes from both sides.
            </p>
            <button className="btn black" disabled={busy} onClick={() => start(false)}>
              <GraduationCap /> Student demo <ArrowUpRight />
            </button>
            <button className="btn lime" disabled={busy} onClick={() => start(true)}>
              <ShieldCheck /> Admin demo <ArrowUpRight />
            </button>
          </>
        )}
      </div>
    </Dialog>
  )
}
function Gate() {
  const { login, page, go, me } = useApp()
  return (
    <div className="empty">
      <ShieldCheck size={36} />
      <h2>{me ? 'This page is unavailable' : 'Sign in to continue'}</h2>
      <button
        className="btn black"
        onClick={() => (me ? go('discover') : login({ page }, page === 'admin' ? 'admin' : 'student'))}
      >
        {me ? 'Discover events' : 'Sign in'}
      </button>
    </div>
  )
}
function Header() {
  const { me, admin, notes, demo, page, go, login, act, modal } = useApp()
  const [menu, setMenu] = useState(false),
    [profile, setProfile] = useState(false)
  const ref = useRef()
  const unread = me && !admin ? notes.filter((n) => !me.read.includes(n.id)).length : 0
  const nav = [
    ['discover', 'Discover', Compass],
    ...(admin ? [['admin', 'Admin panel', ShieldCheck]] : [['my-events', 'My events', Ticket]]),
    ['teams', 'Teams', Users],
    ['leaderboard', 'Leaderboard', Trophy],
  ]
  function hide() {
    setMenu(false)
    setProfile(false)
  }
  useEffect(() => {
    const outside = (e) => {
      if (!ref.current?.contains(e.target) || e.key === 'Escape') hide()
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', outside)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', outside)
    }
  }, [])
  useEffect(hide, [page, modal])
  function jump(key) {
    hide()
    if (key === 'my-events' && !me) login({ page: key })
    else go(key)
  }
  const account = me ? (
    <div className="profile-links">
      <div className="id-card">
        <b>{me.name}</b>
        <small>
          {demo ? 'Private demo · ' : ''}
          {admin ? 'Administrator' : me.college + ' · ' + me.branch}
        </small>
      </div>
      <button onClick={() => jump(admin ? 'admin' : 'dashboard')}>
        <LayoutDashboard />
        {admin ? 'Admin dashboard' : 'Student dashboard'}
      </button>
      {demo && (
        <button
          onClick={async () => {
            hide()
            if (await act('demo', { admin: !admin })) go(admin ? 'dashboard' : 'admin')
          }}
        >
          <Repeat2 />
          Switch to {admin ? 'student' : 'admin'} demo
        </button>
      )}
      <button
        onClick={async () => {
          hide()
          if (await act('logout')) go('discover')
        }}
      >
        <LogOut />
        Sign out
      </button>
    </div>
  ) : null
  const links = nav.map(([key, name, Icon]) => (
    <button className={page === key ? 'active' : ''} key={key} onClick={() => jump(key)}>
      <Icon />
      {name}
    </button>
  ))
  return (
    <header ref={ref}>
      <div className="wrap navrow">
        <Logo />
        <nav>{links}</nav>
        <div className="tools">
          {me ? (
            <>
              <button
                aria-label="Notifications"
                className="bell"
                onClick={() => jump(admin ? 'admin/notifications' : 'notifications')}
              >
                <Bell />
                {unread > 0 && <i />}
              </button>
              <button
                className="profile-trigger"
                aria-label="Account menu"
                aria-expanded={profile}
                onClick={() => {
                  setProfile(!profile)
                  setMenu(false)
                }}
              >
                <span className="avatar">{initial(me.name)}</span>
                <ChevronDown size={16} />
              </button>
              {profile && <div className="popover account">{account}</div>}
            </>
          ) : (
            <>
              <span className="city">
                <MapPin size={17} />
                Bengaluru
              </span>
              <button className="btn white login" onClick={() => login()}>
                Sign in <ArrowUpRight />
              </button>
            </>
          )}
          <button
            className="hamb"
            aria-label="Navigation"
            aria-expanded={menu}
            onClick={() => {
              setMenu(!menu)
              setProfile(false)
            }}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      {menu && (
        <div className="popover mobile-nav">
          {links}
          {account || (
            <button onClick={() => login(null, 'admin')}>
              <ShieldCheck />
              Admin portal
            </button>
          )}
        </div>
      )}
    </header>
  )
}
createRoot(document.getElementById('root')).render(<App />)
