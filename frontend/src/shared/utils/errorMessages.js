const FRIENDLY_BY_STATUS = {
  400: 'Please check the highlighted fields and try again.',
  401: 'Your session expired or your credentials are incorrect. Please sign in again.',
  403: 'You do not have permission to perform this action.',
  404: 'We could not find the requested item or page.',
  409: 'This action conflicts with an existing record or booking.',
  413: 'Uploaded files are too large. Try smaller images.',
  429: 'Too many attempts. Please wait a moment before trying again.',
  500: 'Something went wrong on our server. Please try again shortly.',
  503: 'The service is temporarily unavailable. Please try again in a moment.',
};

const FRIENDLY_PATTERNS = [
  [/network error|failed to fetch|econnrefused|err_network/i, 'Unable to reach the server. Check your internet connection and try again.'],
  [/timeout/i, 'The request timed out. Please try again.'],
  [/invalid credentials/i, 'Incorrect email, phone number, or password.'],
  [/already exists|duplicate key/i, 'An account or entry with those details already exists.'],
  [/cast to objectid failed/i, 'Invalid reference ID provided. Please select a valid item.'],
  [/validation failed/i, 'Please review the highlighted fields and fix any errors.'],
];

/**
 * Normalizes Axios / backend Joi & express-validator errors into a clean
 * user-friendly message and a field-level error dictionary for Formik.
 */
export function parseApiError(err) {
  if (!err) {
    return { status: 0, message: 'Something went wrong. Please try again.', fieldErrors: {} };
  }

  const status = err.response?.status ?? err.status ?? 0;
  const data = err.response?.data || {};
  const details = Array.isArray(data.details)
    ? data.details
    : Array.isArray(err.details)
      ? err.details
      : [];

  const fieldErrors = {};
  for (const d of details) {
    if (d?.field && d?.message && !fieldErrors[d.field]) {
      fieldErrors[d.field] = String(d.message).replace(/^"([^"]+)"\s*/, '$1 ');
    }
  }

  let rawMessage =
    data.error ||
    data.message ||
    (typeof err.message === 'string' ? err.message : '') ||
    '';

  rawMessage = String(rawMessage).replace(/^"([^"]+)"\s*/, '$1 ').trim();

  for (const [pattern, friendly] of FRIENDLY_PATTERNS) {
    if (pattern.test(rawMessage)) {
      return { status, message: friendly, fieldErrors, details };
    }
  }

  const message = rawMessage || FRIENDLY_BY_STATUS[status] || 'Something went wrong. Please try again.';
  return { status, message, fieldErrors, details };
}

/**
 * Helper for Formik submit handlers: applies server-returned field errors
 * directly to matching Formik fields and sets a user-friendly status banner.
 */
export function applyFormikApiError(err, { setErrors, setStatus } = {}, fallbackMessage) {
  const parsed = parseApiError(err);
  if (setErrors && Object.keys(parsed.fieldErrors).length > 0) {
    setErrors(parsed.fieldErrors);
  }
  const msg = parsed.message || fallbackMessage || 'Could not complete your request.';
  if (setStatus) setStatus(msg);
  return msg;
}
