const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5050/api/v1'

export class ApiError extends Error {
  code: string
  status: number | null
  details: unknown

  constructor(message: string, code: string, status: number | null, details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
    this.details = details
  }
}

interface ErrorBody {
  error: { code: string; message: string; details?: unknown }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...init?.headers,
      },
    })
  } catch {
    // Network failure (server unreachable, DNS, CORS, offline, etc.)
    throw new ApiError('Could not reach the server. Check your connection and try again.', 'NETWORK_ERROR', null)
  }

  if (!response.ok) {
    let body: ErrorBody | null = null
    try {
      body = (await response.json()) as ErrorBody
    } catch {
      // Non-JSON error body (e.g. an upstream proxy error) — fall through to the generic message below.
    }

    throw new ApiError(
      body?.error.message ?? 'Something went wrong. Please try again.',
      body?.error.code ?? 'UNKNOWN_ERROR',
      response.status,
      body?.error.details,
    )
  }

  if (response.status === 204) {
    return undefined as T
  }

  return (await response.json()) as T
}

export const apiClient = {
  get: <T>(path: string) => request<T>(path, { method: 'GET' }),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'POST', body: body !== undefined ? JSON.stringify(body) : undefined }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'PATCH', body: body !== undefined ? JSON.stringify(body) : undefined }),
}
