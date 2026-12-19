import type { Request } from 'express';
import { isTrustedCaller } from '@shared/http/trusted-callers.js';

const IPV4_MAPPED = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i;

// Express resolves `request.ip` with the `trust proxy` setting that
// applyTrustedCallers sets (SPEC-0009 R5): the address the web app states in
// X-Forwarded-For, or the connecting address for any other caller.
// IPv4-mapped IPv6 addresses are kept in IPv4 form (R8).
export function ipOf(request: Request): string | null {
  const ip = request.ip;
  if (!ip) return null;

  return IPV4_MAPPED.exec(ip)?.[1] ?? ip;
}

// SPEC-0011 R16: the country the CDN reported, taken from X-Client-Country only
// when the connection comes from a trusted caller (the web app). XX (unknown)
// and T1 (Tor) say nothing about a country.
const COUNTRY = /^[A-Z]{2}$/;
const NO_COUNTRY = new Set(['XX', 'T1']);

export function countryOf(request: Request): string | null {
  if (!isTrustedCaller(request)) return null;

  const value = request.header('x-client-country');
  if (!value || !COUNTRY.test(value) || NO_COUNTRY.has(value)) return null;

  return value;
}

export function contextOf(request: Request): {
  ip: string | null;
  userAgent: string | null;
} {
  return {
    ip: ipOf(request),
    userAgent: request.header('user-agent') ?? null,
  };
}
