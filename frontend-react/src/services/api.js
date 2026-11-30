import axios from 'axios'

export const TOKEN_KEY = 'access_token'

const api = axios.create({
  baseURL: '/api',
  timeout: 15000,
})

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      sessionStorage.removeItem(TOKEN_KEY)
    }
    return Promise.reject(error)
  },
)

export const authApi = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  me: () => api.get('/auth/me'),
  logout: () => api.post('/auth/logout'),
  changePassword: (data) => api.put('/auth/change-password', data),
}

export const profileApi = {
  get: () => api.get('/profile/'),
  save: (data) => api.put('/profile/', data),
  completion: () => api.get('/profile/completion'),
  uploadPicture: (file) => {
    const form = new FormData()
    form.append('file', file)
    return api.post('/profile/picture', form)
  },
  deletePicture: () => api.delete('/profile/picture'),
}

export function getApiError(error, context = 'general') {
  const response = error?.response

  if (!response) {
    if (error?.code === 'ECONNABORTED' || /timeout/i.test(error?.message || '')) {
      return 'The request timed out. Please try again.'
    }
    return 'Unable to reach the server. Check your connection and try again.'
  }

  const { status, data } = response
  const detail = data?.detail

  if (context === 'login' && (status === 401 || status === 404)) {
    return 'Incorrect email or password.'
  }
  if (context === 'register' && status === 409) {
    return 'An account with this email is already registered.'
  }
  if (context === 'change-password' && typeof detail === 'string' && /current password is incorrect/i.test(detail)) {
    return 'Your current password is incorrect.'
  }
  if (typeof detail === 'string' && detail.trim()) return detail
  if (Array.isArray(detail)) {
    const labels = {
      email: 'Email address',
      password: 'Password',
      name: 'Name',
      phone_number: 'Phone number',
      date_of_birth: 'Date of birth',
      gender: 'Gender',
      branch: 'Branch',
      address: 'Permanent address',
      linkedin_url: 'LinkedIn URL',
      github_url: 'GitHub URL',
      current_password: 'Current password',
      new_password: 'New password',
    }
    const messages = detail.slice(0, 3).map((issue) => {
      const field = Array.isArray(issue.loc) ? issue.loc[issue.loc.length - 1] : ''
      const label = labels[field] || (field ? String(field).replaceAll('_', ' ') : '')
      if (field === 'email' && /valid email/i.test(issue.msg || '')) return 'Enter a valid email address.'
      if (/field required/i.test(issue.msg || '')) return `${label || 'This field'} is required.`
      return label ? `${label}: ${issue.msg || 'is invalid'}.` : (issue.msg || 'Please review this field.')
    })
    if (messages.length) return [...new Set(messages)].join(' ')
  }
  if (typeof data?.message === 'string' && data.message.trim()) return data.message
  if (status === 401) return 'Your session has expired. Please sign in again.'
  if (status === 403) return 'You do not have permission to perform this action.'
  if (status === 422) return 'Please check the form fields and try again.'
  if (status >= 500) return 'The server could not complete your request. Please try again.'
  return 'The request could not be completed. Please try again.'
}
