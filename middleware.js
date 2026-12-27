// @ts-check
import { next } from '@vercel/functions';
import { checkPassword } from './password-gate.js';

export const config = { runtime: 'nodejs' };

/** @param {Request} request */
export default function middleware(request) {
  const result = checkPassword(request.headers.get('authorization'), process.env.LOCAL_SITE_PASSWORD);
  if (!result) return next();

  if (result.status === 503) {
    console.error('LOCAL_SITE_PASSWORD is not configured.');
  }
  return new Response(result.body, { status: result.status, headers: result.headers });
}
