import { getStore } from '@netlify/blobs'
import { api } from '../../server/api.js'

export const config = { path: '/api/app' }
export default async (request, context) => {
  const blobs = getStore({ name: 'festflow-v1', consistency: 'strong' })
  return api(
    request,
    {
      load: (key) => blobs.getWithMetadata(key, { type: 'json' }),
      async save(key, db, etag) {
        const condition = etag ? { onlyIfMatch: etag } : { onlyIfNew: true }
        const { modified } = await blobs.setJSON(key, db, { ...condition, metadata: { updated: Date.now() } })
        return modified
      },
    },
    context.ip
  )
}
