import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { BlobsServer } from '@netlify/blobs/server'
import { getStore, setEnvironmentContext } from '@netlify/blobs'
import cleanup from '../netlify/functions/cleanup.mjs'
import handler from '../netlify/functions/app.mjs'

test('Netlify Function persists updates in the local Blobs emulator and keeps demo changes private', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'festflow-blobs-'))
  const server = new BlobsServer({ directory, token: 'local-test' })
  const { port } = await server.start()
  t.after(async () => {
    await server.stop()
    await rm(directory, { recursive: true, force: true })
  })
  setEnvironmentContext({ siteID: 'local', apiURL: 'http://localhost:' + port, token: 'local-test' })
  let cookies = ''
  async function send(payload) {
    const request = new Request('https://local.test/api/app', {
      method: payload ? 'POST' : 'GET',
      headers: { cookie: cookies, 'content-type': 'application/json', 'x-festflow': '1' },
      body: JSON.stringify(payload),
    })
    const res = await handler(request, { ip: 'test' })
    assert.equal(res.status, 200)
    const fresh = res.headers.getSetCookie()
    if (fresh.length) cookies = fresh.map((c) => c.split(';')[0]).join('; ')
    return res.json()
  }
  const shared = await send()
  const store = getStore({ name: 'festflow-v1', consistency: 'strong' })
  await store.setJSON('demo-old', {}, { metadata: { updated: 1 } })
  const demo = await send({ action: 'demo', admin: true })
  assert.equal(demo.admin, true)
  assert.equal(demo.demo, true)
  await send({ action: 'delete', eventId: 'e1' })
  await cleanup()
  assert.equal(await store.get('demo-old'), null)
  const result = await send()
  assert.equal(result.events.length, demo.events.length - 1)
  cookies = ''
  assert.deepEqual((await send()).events, shared.events)
})
