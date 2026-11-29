export async function syncFirebaseSession(user, { fullName, preferredLanguage } = {}) {
  const idToken = await user.getIdToken();
  const res = await fetch('/api/auth/firebase', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      idToken,
      ...(fullName ? { fullName } : {}),
      ...(preferredLanguage ? { preferredLanguage } : {}),
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) {
    throw new Error(data.message || 'Could not start your farmer session. Please try again.');
  }
  return data;
}

export function getFirebaseAuthErrorMessage(err) {
  const code = err?.code || '';
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Google sign-in was cancelled. Please try again.';
    case 'auth/popup-blocked':
      return 'Pop-up was blocked by your browser. Please allow pop-ups and try again.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your internet connection and try again.';
    case 'auth/invalid-phone-number':
      return 'Please enter a valid 10-digit Indian mobile number.';
    case 'auth/too-many-requests':
      return 'Too many OTP attempts. Please wait a few minutes and try again.';
    case 'auth/invalid-verification-code':
      return 'Invalid 6-digit OTP. Please check the code and try again.';
    case 'auth/code-expired':
    case 'auth/session-expired':
      return 'This OTP has expired. Please tap Resend OTP to request a new code.';
    case 'auth/captcha-check-failed':
      return 'reCAPTCHA check failed. Please refresh the page and try again.';
    default:
      return err?.message || 'Authentication failed. Please try again.';
  }
}
