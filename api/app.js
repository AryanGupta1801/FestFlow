import { api } from '../server/api.js'
import { vercelStore } from '../server/vercel-store.js'

// Vercel's Web Handler passes through both HttpOnly cookies used by demo sessions.
export default {
  fetch(request) {
    return api(request, vercelStore, request.headers.get('x-real-ip') || 'unknown')
  },
}
