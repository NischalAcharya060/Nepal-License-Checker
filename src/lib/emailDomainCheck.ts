// src/lib/emailDomainCheck.ts
import dns from 'node:dns/promises'
import { KNOWN_VALID_EMAIL_DOMAINS } from '@/utils/emailValidation'

const DNS_TIMEOUT_MS = 2500

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('DNS_TIMEOUT')), ms)
    promise.then(
      (val) => {
        clearTimeout(timer)
        resolve(val)
      },
      (err) => {
        clearTimeout(timer)
        reject(err)
      }
    )
  })
}

const DEFINITIVE_MISSING_CODES = new Set(['ENOTFOUND', 'ENODATA', 'NXDOMAIN'])

/**
 * Verifies on the server that an email domain has MX (or A/AAAA fallback) records
 * so typo/non-existent domains like `gmail.clm` or `asdf1234.com` are rejected.
 * Transient DNS timeouts/network errors fail open to avoid blocking valid users.
 */
export async function verifyEmailDomainAcceptsMail(domain: string): Promise<{
  valid: boolean
  reason?: 'no_domain' | 'no_mail_records'
}> {
  const cleanDomain = domain.trim().toLowerCase()
  if (!cleanDomain) {
    return { valid: false, reason: 'no_domain' }
  }

  if (KNOWN_VALID_EMAIL_DOMAINS.has(cleanDomain)) {
    return { valid: true }
  }

  try {
    const mxRecords = await withTimeout(dns.resolveMx(cleanDomain), DNS_TIMEOUT_MS)
    if (Array.isArray(mxRecords) && mxRecords.length > 0) {
      // Null MX (RFC 7505) has priority 0 and empty exchange "."
      const hasValidExchange = mxRecords.some(
        (r) => r.exchange && r.exchange.trim() !== '' && r.exchange.trim() !== '.'
      )
      return hasValidExchange ? { valid: true } : { valid: false, reason: 'no_mail_records' }
    }
    return { valid: false, reason: 'no_mail_records' }
  } catch (mxErr: unknown) {
    const code = (mxErr as { code?: string; message?: string })?.code
    const message = (mxErr as { message?: string })?.message

    if (message === 'DNS_TIMEOUT') {
      return { valid: true }
    }

    if (code === 'ENOTFOUND') {
      return { valid: false, reason: 'no_domain' }
    }

    // Per RFC 5321, domains without MX may still accept mail via A/AAAA record
    if (code === 'ENODATA') {
      try {
        const aRecords = await withTimeout(dns.resolve4(cleanDomain), DNS_TIMEOUT_MS)
        if (Array.isArray(aRecords) && aRecords.length > 0) {
          return { valid: true }
        }
      } catch (aErr: unknown) {
        const aCode = (aErr as { code?: string })?.code
        if (!aCode || !DEFINITIVE_MISSING_CODES.has(aCode)) {
          return { valid: true }
        }
      }

      try {
        const aaaaRecords = await withTimeout(dns.resolve6(cleanDomain), DNS_TIMEOUT_MS)
        if (Array.isArray(aaaaRecords) && aaaaRecords.length > 0) {
          return { valid: true }
        }
      } catch (aaaaErr: unknown) {
        const aaaaCode = (aaaaErr as { code?: string })?.code
        if (!aaaaCode || !DEFINITIVE_MISSING_CODES.has(aaaaCode)) {
          return { valid: true }
        }
      }

      return { valid: false, reason: 'no_mail_records' }
    }

    // Transient DNS failures (EAI_AGAIN, ESERVFAIL, ECONNREFUSED, etc.) fail open
    return { valid: true }
  }
}
