import { getToken, saveToken, removeToken } from './token'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL

function apiUrl(path) {
  return `${API_BASE_URL}${path}`
}

function getHeaders() {
  return {
    Authorization: `Bearer ${getToken()}`,
    'Content-Type': 'application/json',
  }
}

export async function login(username, password) {
  const response = await fetch(apiUrl('/auth/login'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ username, password }),
  })

  let data

  try {
    data = await response.json()
  } catch {
    throw {
      status: response.status,
      code: 'unknown_error',
      message: 'Request failed with status ' + response.status,
    }
  }

  if (!response.ok) {
    throw {
      status: response.status,
      code: data.error?.code || 'unknown_error',
      message: data.error?.message || data.message || 'Login failed',
    }
  }

  saveToken(data.access_token)
  return data
}

export function logout() {
  removeToken()
}

export async function request(path, options = {}) {
  const response = await fetch(apiUrl(path), {
    method: options.method || 'GET',
    headers: getHeaders(),
    body: options.body ? JSON.stringify(options.body) : undefined,
  })

  if (response.status === 204) {
    return null
  }

  if (response.ok) {
    const text = await response.text()
    return text ? JSON.parse(text) : null
  }

  let apiError

  try {
    const data = await response.json()

    if (data.error && data.error.code && data.error.message) {
      apiError = {
        status: response.status,
        code: data.error.code,
        message: data.error.message,
      }
    } else {
      apiError = {
        status: response.status,
        code: 'unknown_error',
        message: 'Request failed with status ' + response.status,
      }
    }
  } catch {
    apiError = {
      status: response.status,
      code: 'unknown_error',
      message: 'Request failed with status ' + response.status,
    }
  }

  throw apiError
}

export async function createTask(taskData) {
  return request('/tasks', {
    method: 'POST',
    body: taskData,
  })
}

export async function register(username, password) {
  return request('/auth/register', {
    method: 'POST',
    body: { username, password },
  })
}
