import { get, put, BlobPreconditionFailedError } from '@vercel/blob'

const path = (key) => 'festflow/v1/' + key + '.json'

export function blobStore(read = get, write = put) {
  return {
    async load(key) {
      // A registration must see the last write, even when the CDN has an older response.
      // Compressed reads return a weak ETag, which Blob rejects for conditional writes.
      const item = await read(path(key), {
        access: 'private',
        useCache: false,
        headers: { 'accept-encoding': 'identity' },
      })
      if (!item) return null
      const data = await new Response(item.stream).json()
      return { data, etag: item.blob.etag }
    },
    async save(key, data, etag) {
      try {
        await write(path(key), JSON.stringify(data), {
          access: 'private',
          contentType: 'application/json',
          addRandomSuffix: false,
          ...(etag ? { ifMatch: etag } : { allowOverwrite: false }),
          ...(key.startsWith('demo-') ? { ttlDays: 8 } : {}),
        })
        return true
      } catch (err) {
        // The API retries the action against the winning revision on contention.
        if (err instanceof BlobPreconditionFailedError) return false
        if (!etag && /already exists|overwrite is not allowed/i.test(err.message)) return false
        throw err
      }
    },
  }
}

export const vercelStore = blobStore()
