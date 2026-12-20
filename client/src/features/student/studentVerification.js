import { authApi } from '../../services/api'

export function isVerificationRequired(error) {
  return error?.response?.status === 403 &&
    error.response.data?.message === 'Please verify your email address.'
}

// End an unverified session so guest-only login and registration pages can open.
export async function leaveVerificationSession() {
  await authApi.get('/sanctum/csrf-cookie')
  await authApi.post('/logout')
  localStorage.removeItem('trenedu.verification.return')
  return true
}
