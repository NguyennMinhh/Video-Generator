const BASE        = `${import.meta.env.VITE_API_URL ?? 'http://localhost:8000'}/api`
export const STATIC = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'

// Converts a relative path like /uploads/images/x.jpg → full URL
export function staticUrl(path) {
  if (!path) return ''
  if (path.startsWith('http')) return path
  return `${STATIC}${path}`
}

async function request(method, path, body) {
  const opts = {
    method,
    headers: body instanceof FormData ? {} : { 'Content-Type': 'application/json' },
    body:    body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
  }
  const res = await fetch(`${BASE}${path}`, opts)
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error(err.detail || 'Request failed')
  }
  return res.json()
}

export const api = {
  get:    (path)        => request('GET',    path),
  post:   (path, body)  => request('POST',   path, body),
  patch:  (path, body)  => request('PATCH',  path, body),
  delete: (path)        => request('DELETE', path),

  // File upload helper
  upload: async (path, file) => {
    const form = new FormData()
    form.append('file', file)
    return request('POST', path, form)
  },

  // Poll a job until done or failed
  pollJob: async (jobId, onProgress) => {
    return new Promise((resolve, reject) => {
      const interval = setInterval(async () => {
        try {
          const status = await request('GET', `/export/${jobId}/status`)
          if (onProgress) onProgress(status.progress || 0)
          if (status.status === 'done') {
            clearInterval(interval)
            resolve(status)
          } else if (status.status === 'failed') {
            clearInterval(interval)
            reject(new Error(status.error || 'Export failed'))
          }
        } catch (e) {
          clearInterval(interval)
          reject(e)
        }
      }, 1500)
    })
  },
}
