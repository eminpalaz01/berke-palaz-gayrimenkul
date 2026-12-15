import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { db } from '@/lib/db'
import { loadConfigFromDB, saveConfigToDB, seedDefaultsIfEmpty } from '@/lib/config-service'
import { withApiSecurity, SecurityPresets } from '@/lib/api-security'
import {
  SETTING_FIELDS,
  getFieldMap,
  validateSettingValue,
  flattenToSettings,
  nestSettings,
} from '@/lib/settings-schema'

const NO_STORE = { 'Cache-Control': 'no-store' }

async function authenticate(): Promise<NextResponse | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get('admin_token')?.value
  if (!token) {
    return NextResponse.json({ success: false, error: 'Oturum bulunamadı' }, { status: 401 })
  }
  const session = await db.admin.verifySession(token)
  if (!session.valid) {
    return NextResponse.json({ success: false, error: 'Geçersiz oturum' }, { status: 401 })
  }
  return null
}

function isCompanyEnabled(value: unknown): boolean {
  return value === true || value === 'true'
}

async function handler(request: NextRequest) {
  try {
    const denied = await authenticate()
    if (denied) return denied

    const config = await loadConfigFromDB()
    const current = flattenToSettings(config)
    const currentCompanyEnabled = isCompanyEnabled(current['company.enabled'])

    if (request.method === 'GET') {
      const values: Record<string, unknown> = {}
      for (const field of SETTING_FIELDS) {
        if (field.requiresCompany && !currentCompanyEnabled) continue
        if (field.key in current) values[field.key] = current[field.key]
      }
      // Stored value may be the string 'true'; the UI expects a real boolean
      values['company.enabled'] = currentCompanyEnabled
      return NextResponse.json(
        { success: true, values, companyEnabled: currentCompanyEnabled },
        { headers: NO_STORE }
      )
    }

    // PUT
    const body = await request.json().catch(() => null)
    const incoming = body?.values
    if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) {
      return NextResponse.json({ success: false, error: 'Geçersiz istek' }, { status: 400 })
    }

    const fieldMap = getFieldMap()
    const entries = Object.entries(incoming as Record<string, unknown>)

    // Company state after this save: incoming toggle wins, else stored value
    const nextCompanyEnabled =
      'company.enabled' in incoming
        ? isCompanyEnabled((incoming as Record<string, unknown>)['company.enabled'])
        : currentCompanyEnabled

    for (const [key, value] of entries) {
      const field = fieldMap.get(key)
      if (!field) {
        return NextResponse.json({ success: false, error: `Bilinmeyen ayar: ${key}` }, { status: 400 })
      }
      if (field.requiresCompany && !nextCompanyEnabled) {
        return NextResponse.json(
          { success: false, error: `${field.label}: Şirket kapalıyken değiştirilemez.` },
          { status: 400 }
        )
      }
      const error = validateSettingValue(field, value)
      if (error) {
        return NextResponse.json({ success: false, error: `${field.label}: ${error}` }, { status: 400 })
      }
    }

    if (entries.length > 0) {
      await seedDefaultsIfEmpty()
      await saveConfigToDB(nestSettings(Object.fromEntries(entries)))
    }
    return NextResponse.json({ success: true }, { headers: NO_STORE })
  } catch (error) {
    console.error('Settings API error:', error)
    return NextResponse.json({ success: false, error: 'Ayarlar işlenemedi' }, { status: 500 })
  }
}

export const GET = withApiSecurity(handler, SecurityPresets.PUBLIC_READ_ONLY)
export const PUT = withApiSecurity(handler, SecurityPresets.PUBLIC_READ_ONLY)
