// scripts/pushNotifications.js
require('dotenv').config();

const crypto = require('crypto');
const webpush = require('web-push');

const LICENSE_REGEX = /^\d{2}-\d{2}-\d{8}$/;

/**
 * Get VAPID configuration
 */
function getVapidConfig() {
    const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || process.env.VAPID_PUBLIC_KEY;
    const privateKey = process.env.VAPID_PRIVATE_KEY;
    const subject = process.env.VAPID_SUBJECT || 'mailto:nepallicensechecker@gmail.com';

    return { publicKey, privateKey, subject };
}

let vapidInitialized = false;

function ensureVapidInitialized() {
    if (vapidInitialized) return true;
    const { publicKey, privateKey, subject } = getVapidConfig();
    if (publicKey && privateKey) {
        try {
            webpush.setVapidDetails(subject, publicKey, privateKey);
            vapidInitialized = true;
            return true;
        } catch (err) {
            console.error('Failed to initialize VAPID details:', err);
            return false;
        }
    }
    return false;
}

let pushSchemaEnsured = false;

/**
 * Ensure push_subscriptions table and indexes exist in Turso SQLite
 */
async function ensurePushTable(db) {
    if (!db) throw new Error('Database client is required');
    if (pushSchemaEnsured) return;

    await db.execute(`
        CREATE TABLE IF NOT EXISTS push_subscriptions (
            id               TEXT PRIMARY KEY,
            endpoint         TEXT NOT NULL UNIQUE,
            p256dh           TEXT NOT NULL,
            auth             TEXT NOT NULL,
            license_number   TEXT,
            user_agent       TEXT,
            status           TEXT NOT NULL DEFAULT 'active',
            created_at       INTEGER NOT NULL,
            updated_at       INTEGER NOT NULL,
            last_notified_at INTEGER,
            last_status_code INTEGER,
            last_error       TEXT,
            expired_at       INTEGER
        )
    `);

    // Idempotent schema upgrade for existing databases missing diagnostic columns
    try {
        const info = await db.execute(`PRAGMA table_info(push_subscriptions)`);
        const existingCols = new Set((info.rows || []).map((r) => String(r.name)));
        const additions = [
            { name: 'last_status_code', type: 'INTEGER' },
            { name: 'last_error', type: 'TEXT' },
            { name: 'expired_at', type: 'INTEGER' },
        ];
        for (const col of additions) {
            if (!existingCols.has(col.name)) {
                await db.execute(`ALTER TABLE push_subscriptions ADD COLUMN ${col.name} ${col.type}`);
            }
        }
    } catch (migErr) {
        console.warn('Could not verify/migrate push_subscriptions columns:', migErr.message || migErr);
    }

    await db.execute(`CREATE INDEX IF NOT EXISTS idx_push_endpoint ON push_subscriptions(endpoint)`);
    await db.execute(`CREATE INDEX IF NOT EXISTS idx_push_lic_status ON push_subscriptions(license_number, status)`);
    await db.execute(`CREATE INDEX IF NOT EXISTS idx_push_status ON push_subscriptions(status)`);

    pushSchemaEnsured = true;
}

function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Save or update a Web Push subscription
 */
async function savePushSubscription(db, { endpoint, p256dh, auth, licenseNumber = null, userAgent = '', previousEndpoint = null }) {
    await ensurePushTable(db);

    if (!endpoint || typeof endpoint !== 'string') {
        throw new Error('Valid subscription endpoint is required');
    }
    if (!p256dh || !auth) {
        throw new Error('Valid p256dh and auth keys are required');
    }

    let cleanLicense = null;
    if (licenseNumber) {
        const raw = String(licenseNumber).trim().toUpperCase();
        if (LICENSE_REGEX.test(raw)) {
            cleanLicense = raw;
        }
    }

    const now = Date.now();

    // If the browser rotated its endpoint (pushsubscriptionchange), carry over the license and retire the old row
    if (previousEndpoint && typeof previousEndpoint === 'string' && previousEndpoint !== endpoint) {
        try {
            const oldRowRes = await db.execute({
                sql: `SELECT id, license_number FROM push_subscriptions WHERE endpoint = ? LIMIT 1`,
                args: [previousEndpoint],
            });
            if (oldRowRes.rows && oldRowRes.rows.length > 0) {
                const oldRow = oldRowRes.rows[0];
                if (!cleanLicense && oldRow.license_number) {
                    cleanLicense = String(oldRow.license_number);
                }
                await db.execute({
                    sql: `
                        UPDATE push_subscriptions
                        SET status = 'expired',
                            last_error = 'Replaced by rotated subscription endpoint',
                            expired_at = ?,
                            updated_at = ?
                        WHERE id = ?
                    `,
                    args: [now, now, String(oldRow.id)],
                });
            }
        } catch (rotErr) {
            console.warn('Failed to retire previous push endpoint during rotation:', rotErr.message || rotErr);
        }
    }

    // Check if subscription endpoint already exists
    const existing = await db.execute({
        sql: `SELECT id, license_number, status FROM push_subscriptions WHERE endpoint = ? LIMIT 1`,
        args: [endpoint],
    });

    if (existing.rows && existing.rows.length > 0) {
        const existingRow = existing.rows[0];
        const subId = String(existingRow.id);

        await db.execute({
            sql: `
                UPDATE push_subscriptions
                SET p256dh = ?,
                    auth = ?,
                    license_number = COALESCE(?, license_number),
                    user_agent = COALESCE(?, user_agent),
                    status = 'active',
                    last_status_code = NULL,
                    last_error = NULL,
                    expired_at = NULL,
                    updated_at = ?
                WHERE id = ?
            `,
            args: [p256dh, auth, cleanLicense, userAgent || null, now, subId],
        });

        return {
            status: 'updated',
            id: subId,
            licenseNumber: cleanLicense || existingRow.license_number,
        };
    }

    // Insert new subscription
    const id = crypto.randomUUID();
    await db.execute({
        sql: `
            INSERT INTO push_subscriptions (
                id, endpoint, p256dh, auth, license_number, user_agent, status, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, 'active', ?, ?)
        `,
        args: [id, endpoint, p256dh, auth, cleanLicense, userAgent || null, now, now],
    });

    return {
        status: 'created',
        id,
        licenseNumber: cleanLicense,
    };
}

/**
 * Unsubscribe an endpoint
 */
async function unsubscribePushSubscription(db, { endpoint, licenseNumber = null }) {
    await ensurePushTable(db);

    if (!endpoint) throw new Error('Endpoint is required');

    let sql = `UPDATE push_subscriptions SET status = 'unsubscribed', updated_at = ? WHERE endpoint = ?`;
    const args = [Date.now(), endpoint];

    if (licenseNumber) {
        sql += ` AND license_number = ?`;
        args.push(String(licenseNumber).trim().toUpperCase());
    }

    const res = await db.execute({ sql, args });
    return {
        success: true,
        affected: res.rowsAffected || 0,
    };
}

/**
 * Dispatch a single Web Push notification with diagnostics & single retry on transient 404
 */
async function dispatchPushNotification(db, { endpoint, p256dh, auth }, payload, options = {}) {
    const { isWelcome = false, retryOn404 = true, retryDelayMs = 1500, initialDelayMs = 0 } = options;
    ensureVapidInitialized();

    const pushSubscription = {
        endpoint,
        keys: { p256dh, auth },
    };

    const stringPayload = typeof payload === 'string' ? payload : JSON.stringify(payload);

    if (initialDelayMs > 0) {
        await sleep(initialDelayMs);
    }

    try {
        const sendResult = await webpush.sendNotification(pushSubscription, stringPayload, {
            TTL: 86400, // 24 hours
            urgency: 'high',
        });
        const statusCode = Number(sendResult?.statusCode || 201);
        if (db) {
            try {
                await db.execute({
                    sql: `
                        UPDATE push_subscriptions
                        SET status = 'active',
                            last_status_code = ?,
                            last_error = NULL,
                            expired_at = NULL
                        WHERE endpoint = ?
                    `,
                    args: [statusCode, endpoint],
                });
            } catch (dbErr) {
                console.warn('Failed to clear push error diagnostics:', dbErr.message || dbErr);
            }
        }
        return { success: true, statusCode };
    } catch (error) {
        const statusCode = Number(error?.statusCode || 0) || null;
        const rawBody = typeof error?.body === 'string' ? error.body.trim() : '';
        const errMsg = (rawBody || error?.message || 'Push delivery failed').slice(0, 300);

        // Retry once after a short delay on 404 (often FCM propagation lag for brand-new tokens)
        if (statusCode === 404 && retryOn404) {
            console.log(`Push returned 404, retrying in ${retryDelayMs}ms: ${endpoint.slice(0, 45)}...`);
            await sleep(retryDelayMs);
            return dispatchPushNotification(db, { endpoint, p256dh, auth }, payload, {
                isWelcome,
                retryOn404: false,
                retryDelayMs: 0,
                initialDelayMs: 0,
            });
        }

        const now = Date.now();

        // 404 Not Found (after retry) or 410 Gone means the subscription has expired or was revoked
        if (statusCode === 404 || statusCode === 410) {
            const contextLabel = isWelcome ? 'welcome check' : 'dispatch';
            console.log(`Push subscription expired (${statusCode}, ${contextLabel}): ${endpoint.slice(0, 45)}...`);
            if (db) {
                try {
                    await db.execute({
                        sql: `
                            UPDATE push_subscriptions
                            SET status = 'expired',
                                last_status_code = ?,
                                last_error = ?,
                                expired_at = ?,
                                updated_at = ?
                            WHERE endpoint = ?
                        `,
                        args: [statusCode, `[${contextLabel}] ${errMsg}`, now, now, endpoint],
                    });
                } catch (dbErr) {
                    console.error('Failed to mark subscription as expired:', dbErr);
                }
            }
            return { success: false, expired: true, statusCode, error: errMsg };
        }

        // Non-expiry failure (e.g., 403, 429, 5xx, network): keep active and store diagnostic info
        console.error(`Failed to deliver push notification (HTTP ${statusCode || 'n/a'}):`, errMsg);
        if (db) {
            try {
                await db.execute({
                    sql: `
                        UPDATE push_subscriptions
                        SET last_status_code = ?,
                            last_error = ?,
                            updated_at = ?
                        WHERE endpoint = ?
                    `,
                    args: [statusCode, errMsg, now, endpoint],
                });
            } catch (dbErr) {
                console.warn('Failed to store push failure diagnostics:', dbErr.message || dbErr);
            }
        }
        return { success: false, expired: false, statusCode, error: errMsg };
    }
}

/**
 * Process all pending push notifications for newly printed licenses
 */
async function processPendingPushNotifications(db) {
    if (!db) return { totalFound: 0, sentCount: 0, expiredCount: 0, failedCount: 0 };
    await ensurePushTable(db);

    const query = `
        SELECT p.id, p.endpoint, p.p256dh, p.auth, p.license_number,
               l.holder_name, l.office, l.category, l.updated_at
        FROM push_subscriptions p
        INNER JOIN licenses l ON p.license_number = l.license_number
        WHERE p.status = 'active'
          AND p.license_number IS NOT NULL
          AND p.last_notified_at IS NULL
    `;

    let res;
    try {
        res = await db.execute(query);
    } catch (err) {
        console.warn(`Failed to query pending push subscriptions: ${err.message}`);
        return { totalFound: 0, sentCount: 0, expiredCount: 0, failedCount: 0, error: err.message };
    }

    const rows = res.rows || [];
    if (rows.length === 0) {
        return { totalFound: 0, sentCount: 0, expiredCount: 0, failedCount: 0 };
    }

    console.log(`📱 Found ${rows.length} pending web push notification(s) matching printed licenses!`);

    let sentCount = 0;
    let expiredCount = 0;
    let failedCount = 0;

    for (const row of rows) {
        const id = String(row.id);
        const endpoint = String(row.endpoint);
        const p256dh = String(row.p256dh);
        const auth = String(row.auth);
        const licenseNumber = String(row.license_number);
        const holderName = String(row.holder_name || 'N/A');
        const office = String(row.office || 'N/A');
        const category = String(row.category || 'N/A');

        const pushPayload = {
            title: '🎉 स्मार्ट लाइसेन्स छापियो! License Printed!',
            body: `लाइसेन्स नं: ${licenseNumber} (${holderName}) को स्मार्ट कार्ड छापिएर ${office} मा तयार छ। विवरण हेर्न यहाँ थिच्नुहोस्।`,
            icon: '/android-chrome-192x192.png',
            badge: '/favicon-32x32.png',
            tag: `lic-${licenseNumber}`,
            data: {
                url: `/?number=${encodeURIComponent(licenseNumber)}`,
                licenseNumber,
                holderName,
                office,
                category,
            },
        };

        const result = await dispatchPushNotification(db, { endpoint, p256dh, auth }, pushPayload);

        if (result.success) {
            sentCount++;
            await db.execute({
                sql: `UPDATE push_subscriptions SET last_notified_at = ?, updated_at = ? WHERE id = ?`,
                args: [Date.now(), Date.now(), id],
            });
            console.log(`  ✓ Sent push notification for license ${licenseNumber}`);
        } else if (result.expired) {
            expiredCount++;
        } else {
            failedCount++;
        }
    }

    return {
        totalFound: rows.length,
        sentCount,
        expiredCount,
        failedCount,
    };
}

/**
 * Send a test or welcome notification to a specific client
 */
async function sendTestPush(db, { endpoint, p256dh, auth, isWelcome = false }) {
    const payload = {
        title: '🔔 Nepal License Checker',
        body: 'तपाईंको डिभाइसमा वेब पुश नोटिफिकेसन सफलतापूर्वक सक्रिय भयो! Push notifications are working perfectly on this device.',
        icon: '/android-chrome-192x192.png',
        badge: '/favicon-32x32.png',
        tag: 'test-push',
        data: {
            url: '/',
            type: isWelcome ? 'welcome' : 'test',
        },
    };

    return dispatchPushNotification(db, { endpoint, p256dh, auth }, payload, {
        isWelcome,
        retryOn404: true,
        retryDelayMs: isWelcome ? 1500 : 1200,
        initialDelayMs: isWelcome ? 800 : 0,
    });
}

/**
 * Get statistics for push subscriptions
 */
async function getPushStats(db) {
    await ensurePushTable(db);

    const res = await db.execute(`
        SELECT
            COUNT(*) as total,
            SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active,
            SUM(CASE WHEN status = 'unsubscribed' THEN 1 ELSE 0 END) as unsubscribed,
            SUM(CASE WHEN status = 'expired' THEN 1 ELSE 0 END) as expired,
            SUM(CASE WHEN last_notified_at IS NOT NULL THEN 1 ELSE 0 END) as notified
        FROM push_subscriptions
    `);

    const row = res.rows[0] || {};
    return {
        total: Number(row.total || 0),
        active: Number(row.active || 0),
        unsubscribed: Number(row.unsubscribed || 0),
        expired: Number(row.expired || 0),
        notified: Number(row.notified || 0),
    };
}

/**
 * Get paginated list of push subscriptions for admin panel
 */
async function getPushLogs(db, { page = 1, limit = 10, search = '', status = 'all' } = {}) {
    await ensurePushTable(db);
    const whereClauses = [];
    const args = [];

    if (status && status !== 'all') {
        whereClauses.push('status = ?');
        args.push(status);
    }
    if (search && search.trim()) {
        whereClauses.push('(license_number LIKE ? OR user_agent LIKE ?)');
        const term = `%${search.trim()}%`;
        args.push(term, term);
    }

    const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    const countRes = await db.execute({
        sql: `SELECT COUNT(*) as count FROM push_subscriptions ${whereSql}`,
        args,
    });
    const total = Number(countRes.rows[0]?.count || 0);

    const offset = Math.max(0, (page - 1) * limit);
    const dataRes = await db.execute({
        sql: `
            SELECT id, endpoint, p256dh, auth, license_number, user_agent, status,
                   created_at, updated_at, last_notified_at, last_status_code, last_error, expired_at
            FROM push_subscriptions
            ${whereSql}
            ORDER BY created_at DESC
            LIMIT ? OFFSET ?
        `,
        args: [...args, limit, offset],
    });

    return {
        logs: dataRes.rows || [],
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
    };
}

/**
 * Send a broadcast notification to active subscribers
 */
async function broadcastPushNotification(db, { title, body, url = '/', tag = 'broadcast', targetLicense = null }) {
    await ensurePushTable(db);

    let sql = `SELECT id, endpoint, p256dh, auth, license_number FROM push_subscriptions WHERE status = 'active'`;
    const args = [];

    if (targetLicense) {
        sql += ` AND license_number = ?`;
        args.push(String(targetLicense).trim().toUpperCase());
    }

    const res = await db.execute({ sql, args });
    const rows = res.rows || [];

    let sentCount = 0;
    let expiredCount = 0;
    let failedCount = 0;

    const payload = {
        title: title || 'Nepal License Checker',
        body: body || 'New update available.',
        icon: '/android-chrome-192x192.png',
        badge: '/favicon-32x32.png',
        tag: tag || 'admin-broadcast',
        data: { url: url || '/' },
    };

    for (const row of rows) {
        const id = String(row.id);
        const endpoint = String(row.endpoint);
        const p256dh = String(row.p256dh);
        const auth = String(row.auth);

        const result = await dispatchPushNotification(db, { endpoint, p256dh, auth }, payload);
        if (result.success) {
            sentCount++;
            await db.execute({
                sql: `UPDATE push_subscriptions SET last_notified_at = ?, updated_at = ? WHERE id = ?`,
                args: [Date.now(), Date.now(), id],
            });
        } else if (result.expired) {
            expiredCount++;
        } else {
            failedCount++;
        }
    }

    return {
        total: rows.length,
        sentCount,
        expiredCount,
        failedCount,
    };
}

/**
 * Delete a push subscription by ID
 */
async function deletePushSubscriptionById(db, id) {
    await ensurePushTable(db);
    const res = await db.execute({
        sql: `DELETE FROM push_subscriptions WHERE id = ?`,
        args: [id],
    });
    return { success: true, affected: res.rowsAffected || 0 };
}

/**
 * Clean up expired or unsubscribed push subscriptions
 */
async function deletePushSubscriptionsByStatus(db, status = 'expired') {
    await ensurePushTable(db);
    const res = await db.execute({
        sql: `DELETE FROM push_subscriptions WHERE status = ?`,
        args: [status],
    });
    return { success: true, affected: res.rowsAffected || 0 };
}

module.exports = {
    getVapidConfig,
    ensurePushTable,
    savePushSubscription,
    unsubscribePushSubscription,
    dispatchPushNotification,
    processPendingPushNotifications,
    sendTestPush,
    getPushStats,
    getPushLogs,
    broadcastPushNotification,
    deletePushSubscriptionById,
    deletePushSubscriptionsByStatus,
};
