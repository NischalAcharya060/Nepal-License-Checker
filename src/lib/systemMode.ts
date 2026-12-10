import { getTurso } from './turso'
import { invalidateMetadataCache } from './metaCache'

export type SystemMode = 'normal' | 'maintenance' | 'degraded'
export type AnnouncementLevel = 'normal' | 'medium' | 'high'

export interface SystemModeConfig {
    mode: SystemMode
    message: string
    announcementEnabled: boolean
    announcementLevel: AnnouncementLevel
    announcementTitleEn: string
    announcementMessageEn: string
    announcementTitleNe: string
    announcementMessageNe: string
    updated_at: number
    updated_by: string
}

const DEFAULT_CONFIG: SystemModeConfig = {
    mode: (process.env.NEXT_PUBLIC_MAINTENANCE === '1' ? 'maintenance' : 'normal') as SystemMode,
    message: '',
    announcementEnabled: false,
    announcementLevel: 'normal',
    announcementTitleEn: '',
    announcementMessageEn: '',
    announcementTitleNe: '',
    announcementMessageNe: '',
    updated_at: 0,
    updated_by: 'system',
}

let memoryCache: { config: SystemModeConfig; expiresAt: number } | null = null
let inFlightFetch: Promise<SystemModeConfig> | null = null
const CACHE_TTL_MS = 60_000 // 60 seconds in-memory cache to minimize Turso HTTP fetches

async function fetchSystemModeFromTurso(): Promise<SystemModeConfig> {
    const url = process.env.TURSO_DATABASE_URL
    const token = process.env.TURSO_AUTH_TOKEN
    if (!url || !token) {
        return DEFAULT_CONFIG
    }

    const httpUrl = url.replace('libsql://', 'https://') + '/v2/pipeline'
    const res = await fetch(httpUrl, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            requests: [
                {
                    type: 'execute',
                    stmt: {
                        sql: "SELECT key, value, updated_at FROM site_stats WHERE key IN ('system_mode', 'system_mode_message', 'system_mode_updated_by', 'announcement_enabled', 'announcement_message', 'announcement_level', 'announcement_title_en', 'announcement_message_en', 'announcement_title_ne', 'announcement_message_ne')",
                    },
                },
            ],
        }),
        cache: 'no-store',
    })

    if (!res.ok) return DEFAULT_CONFIG
    const data = await res.json().catch(() => null)
    const rows = data?.results?.[0]?.response?.result?.rows || []

    let mode: SystemMode = DEFAULT_CONFIG.mode
    let message = ''
    let announcementEnabled = false
    let legacyAnnouncementMessage = ''
    let announcementLevel: AnnouncementLevel = 'normal'
    let announcementTitleEn = ''
    let announcementMessageEn = ''
    let announcementTitleNe = ''
    let announcementMessageNe = ''
    let updatedAt = 0
    let updatedBy = 'system'

    for (const row of rows) {
        const k = row[0]?.value
        const v = row[1]?.value
        const u = Number(row[2]?.value || 0)
        if (k === 'system_mode' && v) {
            if (v === 'normal' || v === 'maintenance' || v === 'degraded') {
                mode = v
            }
            if (u > updatedAt) updatedAt = u
        } else if (k === 'system_mode_message' && v) {
            message = String(v)
        } else if (k === 'system_mode_updated_by' && v) {
            updatedBy = String(v)
        } else if (k === 'announcement_enabled' && v !== undefined && v !== null) {
            announcementEnabled = String(v) === '1' || String(v) === 'true'
            if (u > updatedAt) updatedAt = u
        } else if (k === 'announcement_message' && v !== undefined && v !== null) {
            legacyAnnouncementMessage = String(v)
        } else if (k === 'announcement_level' && v) {
            if (v === 'normal' || v === 'medium' || v === 'high') {
                announcementLevel = v
            }
        } else if (k === 'announcement_title_en' && v !== undefined && v !== null) {
            announcementTitleEn = String(v)
        } else if (k === 'announcement_message_en' && v !== undefined && v !== null) {
            announcementMessageEn = String(v)
        } else if (k === 'announcement_title_ne' && v !== undefined && v !== null) {
            announcementTitleNe = String(v)
        } else if (k === 'announcement_message_ne' && v !== undefined && v !== null) {
            announcementMessageNe = String(v)
        }
    }

    return {
        mode,
        message,
        announcementEnabled,
        announcementLevel,
        announcementTitleEn,
        announcementMessageEn: announcementMessageEn || legacyAnnouncementMessage,
        announcementTitleNe,
        announcementMessageNe,
        updated_at: updatedAt,
        updated_by: updatedBy,
    }
}

export async function getSystemMode(forceRefresh: boolean = false): Promise<SystemModeConfig> {
    const now = Date.now()
    if (!forceRefresh && memoryCache && now < memoryCache.expiresAt) {
        return memoryCache.config
    }
    if (!forceRefresh && inFlightFetch) {
        return inFlightFetch
    }
    inFlightFetch = fetchSystemModeFromTurso()
        .then((config) => {
            memoryCache = { config, expiresAt: Date.now() + CACHE_TTL_MS }
            return config
        })
        .catch(() => {
            return memoryCache?.config || DEFAULT_CONFIG
        })
        .finally(() => {
            inFlightFetch = null
        })
    return inFlightFetch
}

export interface AnnouncementUpdateInput {
    enabled: boolean
    level?: AnnouncementLevel
    titleEn?: string
    messageEn?: string
    titleNe?: string
    messageNe?: string
}

export async function setSystemMode(
    mode: SystemMode,
    message: string = '',
    updatedBy: string = 'admin',
    announcement?: AnnouncementUpdateInput
): Promise<SystemModeConfig> {
    const now = Date.now()
    const db = getTurso()

    const current = announcement ? null : await getSystemMode().catch(() => DEFAULT_CONFIG)
    const nextAnnouncementEnabled = announcement ? Boolean(announcement.enabled) : Boolean(current?.announcementEnabled)
    const rawLevel = announcement?.level ?? current?.announcementLevel ?? 'normal'
    const nextAnnouncementLevel: AnnouncementLevel =
        rawLevel === 'medium' || rawLevel === 'high' ? rawLevel : 'normal'
    const nextTitleEn = announcement ? (announcement.titleEn || '').trim() : (current?.announcementTitleEn || '')
    const nextMessageEn = announcement ? (announcement.messageEn || '').trim() : (current?.announcementMessageEn || '')
    const nextTitleNe = announcement ? (announcement.titleNe || '').trim() : (current?.announcementTitleNe || '')
    const nextMessageNe = announcement ? (announcement.messageNe || '').trim() : (current?.announcementMessageNe || '')

    await db.batch(
        [
            {
                sql: `INSERT INTO site_stats (key, value, updated_at) VALUES ('system_mode', ?, ?)
                      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
                args: [mode, now],
            },
            {
                sql: `INSERT INTO site_stats (key, value, updated_at) VALUES ('system_mode_message', ?, ?)
                      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
                args: [message.trim(), now],
            },
            {
                sql: `INSERT INTO site_stats (key, value, updated_at) VALUES ('system_mode_updated_by', ?, ?)
                      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
                args: [updatedBy.trim(), now],
            },
            {
                sql: `INSERT INTO site_stats (key, value, updated_at) VALUES ('announcement_enabled', ?, ?)
                      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
                args: [nextAnnouncementEnabled ? '1' : '0', now],
            },
            {
                sql: `INSERT INTO site_stats (key, value, updated_at) VALUES ('announcement_level', ?, ?)
                      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
                args: [nextAnnouncementLevel, now],
            },
            {
                sql: `INSERT INTO site_stats (key, value, updated_at) VALUES ('announcement_title_en', ?, ?)
                      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
                args: [nextTitleEn, now],
            },
            {
                sql: `INSERT INTO site_stats (key, value, updated_at) VALUES ('announcement_message_en', ?, ?)
                      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
                args: [nextMessageEn, now],
            },
            {
                sql: `INSERT INTO site_stats (key, value, updated_at) VALUES ('announcement_title_ne', ?, ?)
                      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
                args: [nextTitleNe, now],
            },
            {
                sql: `INSERT INTO site_stats (key, value, updated_at) VALUES ('announcement_message_ne', ?, ?)
                      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
                args: [nextMessageNe, now],
            },
        ],
        'write'
    )

    const updatedConfig: SystemModeConfig = {
        mode,
        message: message.trim(),
        announcementEnabled: nextAnnouncementEnabled,
        announcementLevel: nextAnnouncementLevel,
        announcementTitleEn: nextTitleEn,
        announcementMessageEn: nextMessageEn,
        announcementTitleNe: nextTitleNe,
        announcementMessageNe: nextMessageNe,
        updated_at: now,
        updated_by: updatedBy.trim(),
    }

    memoryCache = { config: updatedConfig, expiresAt: now + CACHE_TTL_MS }
    invalidateMetadataCache()
    return updatedConfig
}
