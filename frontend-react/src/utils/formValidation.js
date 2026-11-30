const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateCredentials({ email, password }, isRegistration = false) {
  if (!email?.trim() || !password) return 'Enter your email address and password.'
  if (!emailPattern.test(email.trim())) return 'Enter a valid email address.'
  if (isRegistration && password.length < 8) return 'Your password must be at least 8 characters.'
  return ''
}
