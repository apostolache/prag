// @ts-check

/**
 * @param {string | null | undefined} authorization
 * @param {string | undefined} password
 */
export function checkPassword(authorization, password) {
  if (!password) {
    return {
      status: 503,
      headers: { 'Cache-Control': 'no-store' },
      body: 'Site password is not configured.',
    };
  }

  const basic = authorization?.match(/^Basic\s+(\S+)$/i);
  if (basic) {
    const credentials = Buffer.from(basic[1], 'base64').toString('utf8');
    const separator = credentials.indexOf(':');
    if (separator !== -1 && credentials.slice(separator + 1) === password) {
      return null;
    }
  }

  return {
    status: 401,
    headers: {
      'WWW-Authenticate': 'Basic realm="Furtuna", charset="UTF-8"',
      'Cache-Control': 'no-store',
    },
    body: 'Site password required.',
  };
}
