import { getStore } from '@netlify/blobs'

// Only remove abandoned, isolated demos. The live workspace has its own key.
export const config = { schedule: '17 3 * * *' }
export default async function cleanup() {
  const store = getStore({ name: 'festflow-v1', consistency: 'strong' })
  const cutoff = Date.now() - 8 * 86400000
  for await (const { blobs } of store.list({ paginate: true })) {
    for (let i = 0; i < blobs.length; i += 10) {
      await Promise.all(
        blobs.slice(i, i + 10).map(async ({ key }) => {
          if (!key.startsWith('demo-')) return
          const meta = await store.getMetadata(key)
          if (meta?.metadata?.updated < cutoff) await store.delete(key)
        })
      )
    }
  }
}
