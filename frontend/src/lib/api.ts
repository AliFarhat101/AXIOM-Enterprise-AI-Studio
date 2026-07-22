async function parseBody(res: Response): Promise<unknown> {
  const contentType = res.headers.get('content-type') ?? ''
  const contentLength = res.headers.get('content-length')

  if (contentLength === '0') return null
  if (!contentType.includes('application/json') && contentLength === null) return null

  try {
    return await res.json()
  } catch {
    return null
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  })

  if (!res.ok) {
    const errData = await parseBody(res)
    const message =
      (errData as { error?: { message?: string } } | null)?.error?.message ??
      `Request failed with status ${res.status}`
    throw new Error(message)
  }

  return parseBody(res) as Promise<T>
}

async function requestForm<T>(path: string, formData: FormData): Promise<T> {
  const res = await fetch(path, {
    method: 'POST',
    credentials: 'include',
    // Do NOT set Content-Type — browser sets it with the correct boundary
    body: formData,
  })

  if (!res.ok) {
    const errData = await parseBody(res)
    const message =
      (errData as { error?: { message?: string } } | null)?.error?.message ??
      `Request failed with status ${res.status}`
    throw new Error(message)
  }

  return parseBody(res) as Promise<T>
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'POST', body: JSON.stringify(body) }),
  postForm: <T>(path: string, formData: FormData) => requestForm<T>(path, formData),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
}
