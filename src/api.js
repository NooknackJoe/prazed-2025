const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001'

// Helper function to get auth token
function getToken() {
  return localStorage.getItem('token')
}

// Helper function to handle API errors
async function handleResponse(response) {
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Network error' }))
    throw new Error(error.error || 'Something went wrong')
  }
  return response.json()
}

// Auth API
export const auth = {
  async register(email, password, name) {
    const response = await fetch(`${API_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, name })
    })
    const data = await handleResponse(response)
    localStorage.setItem('token', data.token)
    return data
  },

  async login(email, password) {
    const response = await fetch(`${API_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    })
    const data = await handleResponse(response)
    localStorage.setItem('token', data.token)
    return data
  },

  async getCurrentUser() {
    const response = await fetch(`${API_URL}/api/auth/me`, {
      headers: {
        'Authorization': `Bearer ${getToken()}`
      }
    })
    return handleResponse(response)
  },

  logout() {
    localStorage.removeItem('token')
  },

  isAuthenticated() {
    return !!getToken()
  }
}

// Users API
export const users = {
  async getAll() {
    const response = await fetch(`${API_URL}/api/users`, {
      headers: {
        'Authorization': `Bearer ${getToken()}`
      }
    })
    return handleResponse(response)
  },

  async getById(id) {
    const response = await fetch(`${API_URL}/api/users/${id}`, {
      headers: {
        'Authorization': `Bearer ${getToken()}`
      }
    })
    return handleResponse(response)
  },

  async getLeaderboard(type = 'global', page = 1, limit = 10, search = '') {
    const params = new URLSearchParams({
      type,
      page: page.toString(),
      limit: limit.toString()
    })

    if (search) {
      params.append('search', search)
    }

    const response = await fetch(`${API_URL}/api/users/leaderboard/top?${params}`, {
      headers: {
        'Authorization': `Bearer ${getToken()}`
      }
    })
    return handleResponse(response)
  },

  async search(query) {
    const response = await fetch(`${API_URL}/api/users/search?q=${encodeURIComponent(query)}`, {
      headers: {
        'Authorization': `Bearer ${getToken()}`
      }
    })
    return handleResponse(response)
  },

  async updateVisibility(visibility) {
    const response = await fetch(`${API_URL}/api/users/visibility`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${getToken()}`
      },
      body: JSON.stringify({ visibility })
    })
    return handleResponse(response)
  }
}

// Praises API
export const praises = {
  async create(toUserId, type, message = '') {
    const response = await fetch(`${API_URL}/api/praises`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${getToken()}`
      },
      body: JSON.stringify({ toUserId, type, message })
    })
    return handleResponse(response)
  },

  async getAll() {
    const response = await fetch(`${API_URL}/api/praises`, {
      headers: {
        'Authorization': `Bearer ${getToken()}`
      }
    })
    return handleResponse(response)
  },

  async getByUserId(userId) {
    const response = await fetch(`${API_URL}/api/praises/user/${userId}`, {
      headers: {
        'Authorization': `Bearer ${getToken()}`
      }
    })
    return handleResponse(response)
  },

  async getRecent(limit = 100) {
    const response = await fetch(`${API_URL}/api/praises/recent?limit=${limit}`, {
      headers: {
        'Authorization': `Bearer ${getToken()}`
      }
    })
    return handleResponse(response)
  }
}

// Contacts API
export const contacts = {
  async sendRequest(toUserId) {
    const response = await fetch(`${API_URL}/api/contacts/request`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${getToken()}`
      },
      body: JSON.stringify({ toUserId })
    })
    return handleResponse(response)
  },

  async getRequests() {
    const response = await fetch(`${API_URL}/api/contacts/requests`, {
      headers: {
        'Authorization': `Bearer ${getToken()}`
      }
    })
    return handleResponse(response)
  },

  async acceptRequest(requestId) {
    const response = await fetch(`${API_URL}/api/contacts/accept/${requestId}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${getToken()}`
      }
    })
    return handleResponse(response)
  },

  async rejectRequest(requestId) {
    const response = await fetch(`${API_URL}/api/contacts/reject/${requestId}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${getToken()}`
      }
    })
    return handleResponse(response)
  },

  async getAll() {
    const response = await fetch(`${API_URL}/api/contacts`, {
      headers: {
        'Authorization': `Bearer ${getToken()}`
      }
    })
    return handleResponse(response)
  },

  async checkContact(userId) {
    const response = await fetch(`${API_URL}/api/contacts/check/${userId}`, {
      headers: {
        'Authorization': `Bearer ${getToken()}`
      }
    })
    return handleResponse(response)
  }
}

// Invitations API
export const invitations = {
  async send(email) {
    const response = await fetch(`${API_URL}/api/invitations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${getToken()}`
      },
      body: JSON.stringify({ email })
    })
    return handleResponse(response)
  }
}
