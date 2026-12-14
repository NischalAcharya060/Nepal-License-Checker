// src/utils/emailValidation.ts

export const EMAIL_REGEX =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/

/**
 * Common invalid TLDs that are almost always typing mistakes for `.com`.
 */
export const INVALID_COM_TLD_TYPOS = new Set([
  'cam',
  'coh',
  'coj',
  'cok',
  'col',
  'clm',
  'con',
  'cmo',
  'cpm',
  'cnm',
  'ckm',
  'cqm',
  'cim',
  'cin',
  'cjm',
  'comm',
  'comn',
  'coml',
  'conm',
  'coim',
  'cojm',
  'copm',
  'coom',
  'comj',
  'comk',
  'vom',
  'xom',
  'ocm',
  'zom',
])

/**
 * Known non-existent / dead typo domains for major email providers.
 */
export const DOMAIN_TYPO_MAP: Record<string, string> = {
  // Gmail typos
  'gamil.com': 'gmail.com',
  'gmial.com': 'gmail.com',
  'gmaill.com': 'gmail.com',
  'gmai.com': 'gmail.com',
  'gmal.com': 'gmail.com',
  'gmali.com': 'gmail.com',
  'gmil.com': 'gmail.com',
  'gmaul.com': 'gmail.com',
  'gnail.com': 'gmail.com',
  'gmaik.com': 'gmail.com',
  'gmaio.com': 'gmail.com',
  'gmqil.com': 'gmail.com',
  'gimail.com': 'gmail.com',
  'gemail.com': 'gmail.com',
  'gamail.com': 'gmail.com',
  'gmailc.om': 'gmail.com',
  'gmai.co': 'gmail.com',
  'gamil.co': 'gmail.com',
  'gmail.co': 'gmail.com',
  'gmail.cm': 'gmail.com',
  'gmail.om': 'gmail.com',
  'gmail.clm': 'gmail.com',
  'gmail.con': 'gmail.com',
  'gmail.cmo': 'gmail.com',
  'gmail.cpm': 'gmail.com',
  'gmail.comm': 'gmail.com',
  'gmail.vom': 'gmail.com',
  'gmail.xom': 'gmail.com',
  'gmail.ocm': 'gmail.com',
  'gmail.net': 'gmail.com',
  'gmail.org': 'gmail.com',
  'gmail.com.np': 'gmail.com',
  'gamil.com.np': 'gmail.com',
  'gmail.cam': 'gmail.com',
  'gmail.coh': 'gmail.com',
  'gmal.co': 'gmail.com',
  'gmil.co': 'gmail.com',
  'gmaii.com': 'gmail.com',
  'gma1l.com': 'gmail.com',
  'gmali.co': 'gmail.com',
  'gemail.co': 'gmail.com',
  'ggmail.com': 'gmail.com',
  'gmailcom': 'gmail.com',

  // Yahoo typos
  'yaho.com': 'yahoo.com',
  'yahooo.com': 'yahoo.com',
  'yhoo.com': 'yahoo.com',
  'yaoo.com': 'yahoo.com',
  'yahho.com': 'yahoo.com',
  'yhaoo.com': 'yahoo.com',
  'yahool.com': 'yahoo.com',
  'yahoo.co': 'yahoo.com',
  'yahoo.cm': 'yahoo.com',
  'yahoo.om': 'yahoo.com',
  'yahoo.clm': 'yahoo.com',
  'yahoo.con': 'yahoo.com',
  'yahoo.cmo': 'yahoo.com',
  'yahoo.cpm': 'yahoo.com',
  'yahoo.comm': 'yahoo.com',
  'yahoo.org': 'yahoo.com',

  // Hotmail typos
  'hotmial.com': 'hotmail.com',
  'hotmai.com': 'hotmail.com',
  'hotmal.com': 'hotmail.com',
  'hotmaill.com': 'hotmail.com',
  'hotmil.com': 'hotmail.com',
  'hotmali.com': 'hotmail.com',
  'hotnail.com': 'hotmail.com',
  'hotmail.co': 'hotmail.com',
  'hotmail.cm': 'hotmail.com',
  'hotmail.om': 'hotmail.com',
  'hotmail.clm': 'hotmail.com',
  'hotmail.con': 'hotmail.com',
  'hotmail.cmo': 'hotmail.com',
  'hotmail.net': 'hotmail.com',
  'hotmail.org': 'hotmail.com',

  // Outlook typos
  'outlok.com': 'outlook.com',
  'outloo.com': 'outlook.com',
  'outllok.com': 'outlook.com',
  'outloook.com': 'outlook.com',
  'outlookk.com': 'outlook.com',
  'outlook.co': 'outlook.com',
  'outlook.cm': 'outlook.com',
  'outlook.om': 'outlook.com',
  'outlook.clm': 'outlook.com',
  'outlook.con': 'outlook.com',
  'outlook.cmo': 'outlook.com',
  'outlook.net': 'outlook.com',
  'outlook.org': 'outlook.com',

  // iCloud typos
  'iclod.com': 'icloud.com',
  'icoud.com': 'icloud.com',
  'iclould.com': 'icloud.com',
  'icluod.com': 'icloud.com',
  'icloud.co': 'icloud.com',
  'icloud.cm': 'icloud.com',
  'icloud.om': 'icloud.com',
  'icloud.clm': 'icloud.com',
  'icloud.con': 'icloud.com',
  'icloud.cmo': 'icloud.com',

  // Live & Proton typos
  'lve.com': 'live.com',
  'live.cm': 'live.com',
  'live.clm': 'live.com',
  'live.con': 'live.com',
  'live.cmo': 'live.com',
  'protonmail.con': 'protonmail.com',
  'protonmail.clm': 'protonmail.com',
  'protonmial.com': 'protonmail.com',
  'proton.con': 'proton.me',
  'proton.clm': 'proton.me',
}

export const KNOWN_VALID_EMAIL_DOMAINS = new Set([
  'gmail.com',
  'googlemail.com',
  'yahoo.com',
  'yahoo.co.uk',
  'yahoo.co.in',
  'yahoo.co.jp',
  'yahoo.ca',
  'yahoo.fr',
  'yahoo.de',
  'yahoo.es',
  'yahoo.it',
  'yahoo.com.au',
  'yahoo.com.br',
  'hotmail.com',
  'hotmail.co.uk',
  'hotmail.fr',
  'hotmail.de',
  'hotmail.es',
  'hotmail.it',
  'outlook.com',
  'outlook.co.uk',
  'outlook.in',
  'outlook.fr',
  'outlook.de',
  'live.com',
  'live.co.uk',
  'live.in',
  'live.ca',
  'msn.com',
  'icloud.com',
  'me.com',
  'mac.com',
  'proton.me',
  'protonmail.com',
  'pm.me',
  'ymail.com',
  'aol.com',
  'zoho.com',
  'mail.com',
  'email.com',
  'qmail.com',
  'gmx.com',
  'fastmail.com',
  'tutanota.com',
  'tuta.com',
  'yandex.com',
  'rediffmail.com',
  'duck.com',
])

const MAJOR_PROVIDERS = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'icloud.com']

function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0
  if (Math.abs(a.length - b.length) > 2) return 99
  const dp: number[] = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    let prev = i - 1
    dp[0] = i
    for (let j = 1; j <= b.length; j++) {
      const temp = dp[j]
      if (a[i - 1] === b[j - 1]) {
        dp[j] = prev
      } else {
        dp[j] = 1 + Math.min(prev, dp[j], dp[j - 1])
      }
      prev = temp
    }
  }
  return dp[b.length]
}

export interface EmailAnalysisResult {
  isValidSyntax: boolean
  normalizedEmail: string
  domain: string
  suggestedEmail: string | null
  /** True when the domain is definitely invalid or a dead provider typo (e.g. .clm, gmail.clm, gamil.com) */
  isBlockedTypo: boolean
}

export function analyzeEmailAddress(rawEmail: string): EmailAnalysisResult {
  const normalizedEmail = rawEmail.trim().toLowerCase()
  const atIndex = normalizedEmail.lastIndexOf('@')
  if (atIndex <= 0 || atIndex === normalizedEmail.length - 1) {
    return {
      isValidSyntax: false,
      normalizedEmail,
      domain: '',
      suggestedEmail: null,
      isBlockedTypo: false,
    }
  }

  const localPart = normalizedEmail.slice(0, atIndex)
  const domain = normalizedEmail.slice(atIndex + 1)

  const domainLabels = domain.split('.')
  const tld = domainLabels[domainLabels.length - 1] || ''

  const isValidSyntax =
    normalizedEmail.length <= 254 &&
    localPart.length <= 64 &&
    domain.length <= 253 &&
    !localPart.startsWith('.') &&
    !localPart.endsWith('.') &&
    !localPart.includes('..') &&
    !domain.includes('..') &&
    /^[a-z]{2,}$/.test(tld) &&
    EMAIL_REGEX.test(normalizedEmail)

  if (!isValidSyntax) {
    return {
      isValidSyntax: false,
      normalizedEmail,
      domain,
      suggestedEmail: null,
      isBlockedTypo: false,
    }
  }

  // 1. Exact match in known dead provider typo map
  if (DOMAIN_TYPO_MAP[domain]) {
    return {
      isValidSyntax: true,
      normalizedEmail,
      domain,
      suggestedEmail: `${localPart}@${DOMAIN_TYPO_MAP[domain]}`,
      isBlockedTypo: true,
    }
  }

  // 2. Gmail / iCloud only exist on .com (any other TLD like gmail.cam, gmail.coh, gmail.xyz is a typo)
  if (domainLabels.length >= 2 && domainLabels[0] === 'gmail' && domain !== 'gmail.com') {
    return {
      isValidSyntax: true,
      normalizedEmail,
      domain,
      suggestedEmail: `${localPart}@gmail.com`,
      isBlockedTypo: true,
    }
  }
  if (domainLabels.length >= 2 && domainLabels[0] === 'icloud' && domain !== 'icloud.com') {
    return {
      isValidSyntax: true,
      normalizedEmail,
      domain,
      suggestedEmail: `${localPart}@icloud.com`,
      isBlockedTypo: true,
    }
  }

  // 3. Invalid .com-typo TLD (e.g., .clm, .coh, .cam, .con, .cmo, .comm) on any domain
  if (INVALID_COM_TLD_TYPOS.has(tld)) {
    const fixedDomain = `${domainLabels.slice(0, -1).join('.')}.com`
    const finalDomain = DOMAIN_TYPO_MAP[fixedDomain] || fixedDomain
    return {
      isValidSyntax: true,
      normalizedEmail,
      domain,
      suggestedEmail: `${localPart}@${finalDomain}`,
      isBlockedTypo: true,
    }
  }

  // 4. Edit-distance-1 check against major providers (only if not a known valid domain)
  if (!KNOWN_VALID_EMAIL_DOMAINS.has(domain)) {
    for (const provider of MAJOR_PROVIDERS) {
      if (levenshteinDistance(domain, provider) === 1) {
        return {
          isValidSyntax: true,
          normalizedEmail,
          domain,
          suggestedEmail: `${localPart}@${provider}`,
          isBlockedTypo: true,
        }
      }
    }
  }

  return {
    isValidSyntax: true,
    normalizedEmail,
    domain,
    suggestedEmail: null,
    isBlockedTypo: false,
  }
}
