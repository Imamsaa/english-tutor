export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) { super(message); this.status = status; }
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (!(options.body instanceof FormData) && options.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  const password = sessionStorage.getItem('erb-app-password');
  if (password) headers.set('x-app-password', password);
  const response = await fetch(path.startsWith('/api') ? path : `/api${path}`, { ...options, headers });
  const contentType = response.headers.get('content-type') || '';
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    if (contentType.includes('application/json')) {
      const payload = await response.json().catch(() => null);
      message = payload?.error || message;
    } else {
      message = (await response.text().catch(() => '')) || message;
    }
    throw new ApiError(message, response.status);
  }
  if (contentType.includes('application/json')) return response.json() as Promise<T>;
  return response as unknown as T;
}

export const jsonBody = (value: unknown) => JSON.stringify(value);
