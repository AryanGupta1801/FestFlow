import { randomBytes, randomUUID, scrypt, timingSafeEqual, createHash } from 'node:crypto'
import { promisify } from 'node:util'
import { seed } from './seed.js'
import { change, visible, check, str, profile } from './actions.js'

const key = () => randomBytes(32).toString('hex')
const hash = (value) => createHash('sha256').update(value).digest('hex')
const same = (a, b) => timingSafeEqual(Buffer.from(hash(a)), Buffer.from(hash(b)))
const derive = async (password, salt) => (await promisify(scrypt)(password, salt, 64)).toString('hex')
const replies = { 'cache-control': 'no-store, private', 'x-content-type-options': 'nosniff' }
const duration = 7 * 86400
const attempts = new Map()
function limit(ip) {
  const now = Date.now()
  if (attempts.size > 10000) attempts.clear()
  const count = attempts.get(ip)
  if (!count || count.until < now) attempts.set(ip, { number: 1, until: now + 60000 })
  else check(++count.number <= 25, 'Too many requests. Try again in a minute.', 429)
}
async function authenticate(db, p) {
  const email = str(p.email, 'email', 200).toLowerCase()
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), 'Enter a valid email address.')
  check(typeof p.password === 'string' && p.password.length <= 256, 'Enter a valid password.')
  const found = db.students.find((s) => s.email === email)
  if (p.action === 'signup') {
    check(p.password.length >= 8, 'Use at least 8 characters for your password.')
    check(!found && email !== adminEmail, 'This email is already registered.')
    const info = profile(p)
    check(!db.students.some((s) => s.usn === info.usn), 'This student ID is already registered.')
    const salt = key()
    const student = {
      ...info,
      id: randomUUID(),
      email,
      password: { salt, value: await derive(p.password, salt) },
      saved: [],
      read: [],
    }
    db.students.push(student)
    return student.id
  }
  if (p.admin) {
    check(
      adminEmail && process.env.ADMIN_PASSWORD?.length >= 12,
      'Admin access needs ADMIN_EMAIL and a 12+ character ADMIN_PASSWORD on the host. You can also try the admin demo.',
      403
    )
    check(
      email === adminEmail && same(p.password, process.env.ADMIN_PASSWORD),
      'Incorrect email or password.',
      401
    )
    return 'admin'
  }
  const value = await derive(p.password, found?.password?.salt || key())
  check(found?.password && same(value, found.password.value), 'Incorrect email or password.', 401)
  return found.id
}
export async function api(request, store, ip = 'local') {
  try {
    const get = request.method === 'GET'
    check(get || request.method === 'POST', 'Unsupported method.', 405)
    let p = { action: 'view' }
    if (!get) {
      check(
        request.headers.get('content-type')?.split(';')[0] === 'application/json' &&
          request.headers.get('x-festflow') === '1',
        'Invalid request.',
        403
      )
      const text = await request.text()
      check(text.length < 120000, 'Request too large.', 413)
      try {
        p = JSON.parse(text)
      } catch {
        check(false, 'Invalid request.')
      }
      check(p && typeof p.action === 'string', 'Invalid request.')
    }
    const cookies = request.headers.get('cookie') || ''
    const cookie = (name) =>
      cookies.match(new RegExp('(?:^|; *)' + name + '=([a-f0-9]{64})(?:;|$)'))?.[1] || ''
    const token = cookie('ff_session'),
      box = cookie('ff_demo')
    const demoAction = p.action === 'demo'
    const auth = ['login', 'signup'].includes(p.action)
    if (auth || demoAction) limit(ip)
    const demoKey = demoAction ? box || key() : box
    const demo = !!demoKey && !auth
    const bucket = demo ? 'demo-' + hash(demoKey) : 'main'
    const secure = request.url.startsWith('https:') || request.headers.get('x-forwarded-proto') === 'https'
    for (let retry = 0; retry < 6; retry++) {
      const entry = await store.load(bucket)
      let db = entry?.data || seed(demo ? 'portfolio' : process.env.FESTFLOW_SEED)
      const now = Date.now(),
        headers = new Headers(replies)
      function set(name, value) {
        headers.append(
          'Set-Cookie',
          name +
            '=' +
            value +
            '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' +
            (value ? duration : 0) +
            (secure ? '; Secure' : '')
        )
      }
      // Keep an untouched public portfolio current for new visitors. Never reschedule
      // events in an active workspace or after any student or organiser has signed in.
      const refreshSamples =
        !demo && db.mode === 'portfolio' && !db.inUse && db.created && now - db.created > 2 * 86400000
      if (refreshSamples) db = seed('portfolio')
      const active = db.sessions.filter((s) => s.expires > now)
      let uid = active.find((s) => s.token === hash(token))?.uid
      db.sessions = active.filter((s) => s.token !== hash(token))
      if (auth || demoAction) {
        uid = demoAction ? (p.admin ? 'admin' : 's0') : await authenticate(db, p)
        const newToken = key()
        set('ff_session', newToken)
        if (demoAction || box) set('ff_demo', demoAction ? demoKey : '')
        db.sessions.push({ uid, token: hash(newToken), expires: now + duration * 1000 })
      } else if (p.action === 'logout') {
        uid = null
        set('ff_session', '')
        set('ff_demo', '')
      } else {
        db.sessions = active
        if (!get) {
          check(uid, 'Please sign in to continue.', 401)
          change(
            db,
            db.students.find((s) => s.id === uid),
            uid === 'admin',
            p
          )
        }
      }
      const student = db.students.find((s) => s.id === uid)
      if (!get || !entry || refreshSamples) {
        if (auth) db.inUse = true
        const committed = await store.save(bucket, db, entry?.etag)
        if (!committed) continue
      }
      if (p.action === 'logout' && demo) return Response.json({ signedOut: true }, { headers })
      return Response.json(visible(db, student, uid === 'admin', demo && !!uid), { headers })
    }
    check(false, 'Another change just arrived. Please retry.', 409)
  } catch (error) {
    if (!error.status) console.error(error)
    return Response.json(
      { error: error.status ? error.message : 'Unable to save or load events. Please retry.' },
      { status: error.status || 500, headers: replies }
    )
  }
}
