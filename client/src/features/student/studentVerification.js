export function isVerificationRequired(error) {
  return error?.response?.status === 403 &&
    error.response.data?.message === 'Please verify your email address.'
}
