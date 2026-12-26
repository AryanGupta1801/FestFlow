import test from 'node:test'
import assert from 'node:assert/strict'
import { BlobPreconditionFailedError } from '@vercel/blob'
import { blobStore } from '../server/vercel-store.js'
import { api } from '../server/api.js'

function storage() {
  const items = new Map()
  const read = async (name, options) => {
    assert.deepEqual(options, {
      access: 'private',
      useCache: false,
      headers: { 'accept-encoding': 'identity' },
    })
    const entry = items.get(name)
    if (!entry) return null
    return { stream: new Response(entry.body).body, blob: { etag: entry.etag } }
  }
  const write = async (name, body, options) => {
    assert.equal(options.access, 'private')
    assert.equal(options.addRandomSuffix, false)
    const last = items.get(name)
    if (!options.ifMatch) assert.equal(options.allowOverwrite, false)
    if (last?.etag !== options.ifMatch) throw new BlobPreconditionFailedError()
    items.set(name, { body, etag: String(1 + Number(last?.etag || 0)), ttl: options.ttlDays })
  }
  return { store: blobStore(read, write), items }
}

test('private Blob adapter detects stale writes and expires only demo data', async () => {
  const { store, items } = storage()
  assert.equal(await store.load('main'), null)
  assert.equal(await store.save('main', { students: 1 }), true)
  assert.equal(await store.save('main', { students: 2 }), false)
  const state = await store.load('main')
  assert.equal(await store.save('main', { students: 3 }, state.etag), true)
  assert.equal(await store.save('main', { students: 4 }, state.etag), false)
  assert.equal((await store.load('main')).data.students, 3)
  assert.equal(items.get('festflow/v1/main.json').ttl, undefined)
  await store.save('demo-user', {})
  assert.equal(items.get('festflow/v1/demo-user.json').ttl, 8)
})
test('a demo student and organiser share a private workspace across requests', async () => {
  const { store } = storage()
  let cookie = ''
  async function send(payload) {
    const request = new Request('https://festflow.example/api/app', {
      method: payload ? 'POST' : 'GET',
      headers: { cookie, 'content-type': 'application/json', 'x-festflow': '1' },
      body: JSON.stringify(payload),
    })
    const result = await api(request, store, 'test')
    assert.equal(result.status, 200)
    const fresh = result.headers.getSetCookie()
    if (fresh.length) cookie = fresh.map((c) => c.split(';')[0]).join('; ')
    return result.json()
  }
  const student = await send({ action: 'demo', admin: false })
  await send({ action: 'register', eventId: 'e0' })
  const admin = await send({ action: 'demo', admin: true })
  const entry = admin.regs.find((r) => r.eventId === 'e0' && r.studentId === student.me.id)
  await send({ action: 'review', id: entry.id, status: 'Approved' })
  const result = await send({ action: 'demo', admin: false })
  assert.equal(result.regs.find((r) => r.id === entry.id).status, 'Approved')
  cookie = ''
  assert.ok(!(await send()).regs.some((r) => r.eventId === 'e0' && r.studentId === student.me.id))
})
