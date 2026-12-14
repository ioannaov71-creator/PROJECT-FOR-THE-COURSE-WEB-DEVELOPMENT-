const API = import.meta.env.VITE_API_URL || 'http://localhost:3000'

export function getToken() { return localStorage.getItem('kurs_token') }

export function decodeToken(token) {
  try {
    const part = token.split('.')[1]
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4)
    const binary = atob(padded)
    const bytes = Uint8Array.from(binary, char => char.charCodeAt(0))
    return JSON.parse(new TextDecoder().decode(bytes))
  } catch {
    return null
  }
}

export function getSession() {
  const token = getToken()
  if (!token) return null
  const payload = decodeToken(token)
  if (!payload || !payload.exp || payload.exp * 1000 <= Date.now() || !['app_user', 'app_admin'].includes(payload.role)) {
    clearSession()
    return null
  }
  let stored = null
  try { stored = JSON.parse(localStorage.getItem('kurs_user')) } catch { stored = null }
  if (!stored) return null
  return {
    ...stored,
    id: payload.sub || stored.id,
    login: payload.login || stored.login,
    name: stored.name || payload.name,
    role: payload.role
  }
}

export function setSession(data) {
  localStorage.setItem('kurs_token', data.access_token)
  localStorage.setItem('kurs_user', JSON.stringify(data.user))
}

export function clearSession() {
  localStorage.removeItem('kurs_token')
  localStorage.removeItem('kurs_user')
}

async function request(path, options = {}, auth = true) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) }
  if (auth && getToken()) headers.Authorization = `Bearer ${getToken()}`
  const response = await fetch(`${API}${path}`, { ...options, headers })
  const text = await response.text()
  let data
  try { data = text ? JSON.parse(text) : null } catch { data = text }
  if (!response.ok) {
    const message = data?.message || data?.details || data?.hint || `Ошибка API (${response.status})`
    const error = new Error(message)
    error.code = data?.code
    error.status = response.status
    throw error
  }
  return data
}

const representation = { Prefer: 'return=representation' }

export const api = {
  login: (login, password) => request('/rpc/login', { method: 'POST', body: JSON.stringify({ p_login: login, p_password: password }) }, false),
  currencies: () => request('/currencies?select=id,code,name,symbol&order=code'),
  sources: () => request('/rate_sources?select=id,name,description&order=name'),
  users: () => request('/users_directory?select=id,login,role,name,created_at&order=id'),
  rates: () => request('/exchange_rates?select=id,rate,rate_date,note,source_id,currency_id,rate_sources(id,name),currencies(id,code,name,symbol)&order=rate_date.desc,id.desc'),
  createRate: body => request('/exchange_rates', { method: 'POST', headers: representation, body: JSON.stringify(body) }),
  updateRate: (id, body) => request(`/exchange_rates?id=eq.${id}`, { method: 'PATCH', headers: representation, body: JSON.stringify(body) }),
  deleteRate: id => request(`/exchange_rates?id=eq.${id}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } }),
  createCurrency: body => request('/currencies', { method: 'POST', headers: representation, body: JSON.stringify(body) }),
  updateCurrency: (id, body) => request(`/currencies?id=eq.${id}`, { method: 'PATCH', headers: representation, body: JSON.stringify(body) }),
  deleteCurrency: id => request(`/currencies?id=eq.${id}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } }),
  createSource: body => request('/rate_sources', { method: 'POST', headers: representation, body: JSON.stringify(body) }),
  updateSource: (id, body) => request(`/rate_sources?id=eq.${id}`, { method: 'PATCH', headers: representation, body: JSON.stringify(body) }),
  deleteSource: id => request(`/rate_sources?id=eq.${id}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } })
}
