import type { RuntimeConfig } from '@/utils/runtime-config'

const DEFAULT_LOGO = '/images/logo.png'
const DEFAULT_LOGO_WHITE = '/images/logo-beyaz.png'

type ConfigLike = Pick<RuntimeConfig, 'company'> | null | undefined

/**
 * Whether the site belongs to a company (agency/office).
 * Controlled by the `company.enabled` config key. Missing key means no company.
 */
export function hasCompany(config: ConfigLike): boolean {
  const enabled = (config?.company as { enabled?: unknown } | undefined)?.enabled
  return enabled === true || enabled === 'true'
}

/**
 * Company logo path. `light` is the dark-coloured logo for light backgrounds,
 * `white` is the white logo for dark backgrounds. Falls back to bundled defaults.
 */
export function getCompanyLogo(config: ConfigLike, variant: 'light' | 'white'): string {
  const company = config?.company as { logoUrl?: string; logoWhiteUrl?: string } | undefined
  if (variant === 'white') {
    return company?.logoWhiteUrl || company?.logoUrl || DEFAULT_LOGO_WHITE
  }
  return company?.logoUrl || DEFAULT_LOGO
}

/** next/image cannot optimize arbitrary remote hosts unless configured. */
export function isRemoteUrl(src: string): boolean {
  return /^https?:\/\//i.test(src)
}
