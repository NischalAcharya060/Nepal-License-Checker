// src/lib/pushClient.ts

export function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = window.atob(base64)
  const outputArray = new Uint8Array(rawData.length)
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i)
  }
  return outputArray
}

function uint8ArraysEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false
  }
  return true
}

function subscriptionKeyMatches(sub: PushSubscription, expectedKeyBytes: Uint8Array): boolean {
  try {
    const rawKey = sub.options?.applicationServerKey
    if (!rawKey) return false
    return uint8ArraysEqual(new Uint8Array(rawKey), expectedKeyBytes)
  } catch {
    return false
  }
}

async function fetchVapidPublicKey(): Promise<string | null> {
  const envKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
  if (envKey) return envKey
  try {
    const res = await fetch('/api/push/key', { cache: 'no-store' })
    if (res.ok) {
      const data = await res.json()
      return data?.publicKey || null
    }
  } catch {
    // Ignore transient network error
  }
  return null
}

export function isPushSupported(): boolean {
  if (typeof window === 'undefined') return false
  return (
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  )
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (!isPushSupported()) return 'unsupported'
  return Notification.permission
}

export async function getOrRegisterServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null

  try {
    let reg = await navigator.serviceWorker.getRegistration()
    if (!reg) {
      reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' })
    }
    await navigator.serviceWorker.ready
    return reg
  } catch (error) {
    console.error('Failed to get/register service worker for push:', error)
    return null
  }
}

export async function getCurrentPushSubscription(): Promise<PushSubscription | null> {
  if (!isPushSupported()) return null

  try {
    const reg = await getOrRegisterServiceWorker()
    if (!reg) return null
    return await reg.pushManager.getSubscription()
  } catch (error) {
    console.error('Error fetching push subscription:', error)
    return null
  }
}

export interface SubscribePushResult {
  success: boolean
  subscription?: PushSubscription
  welcomeSent?: boolean
  expired?: boolean
  statusCode?: number | null
  error?: string
}

const PUSH_SYNC_CACHE_KEY = 'nlc_push_sync_v1'
const PUSH_SYNC_TTL_MS = 24 * 60 * 60 * 1000 // Re-sync at most once per 24h per endpoint+license

function markPushSynced(endpoint: string, licenseNumber?: string | null) {
  try {
    const signature = `${endpoint}|${licenseNumber || ''}`
    localStorage.setItem(PUSH_SYNC_CACHE_KEY, JSON.stringify({ sig: signature, ts: Date.now() }))
  } catch {
    // localStorage may be blocked in strict private modes
  }
}

function isPushRecentlySynced(endpoint: string, licenseNumber?: string | null): boolean {
  try {
    const raw = localStorage.getItem(PUSH_SYNC_CACHE_KEY)
    if (!raw) return false
    const parsed = JSON.parse(raw)
    const signature = `${endpoint}|${licenseNumber || ''}`
    return parsed?.sig === signature && typeof parsed?.ts === 'number' && Date.now() - parsed.ts < PUSH_SYNC_TTL_MS
  } catch {
    return false
  }
}

export async function subscribeUserToPush(options?: {
  licenseNumber?: string | null
  sendWelcome?: boolean
}): Promise<SubscribePushResult> {
  if (!isPushSupported()) {
    return {
      success: false,
      error: 'Push notifications are not supported in this browser.',
    }
  }

  try {
    const permission = await Notification.requestPermission()
    if (permission !== 'granted') {
      return {
        success: false,
        error:
          permission === 'denied'
            ? 'Notification permission was denied. Please allow notifications in your browser settings.'
            : 'Notification permission was dismissed.',
      }
    }

    const reg = await getOrRegisterServiceWorker()
    if (!reg) {
      return {
        success: false,
        error: 'Could not initialize service worker for notifications.',
      }
    }

    // Retrieve VAPID public key
    const publicKey = await fetchVapidPublicKey()
    if (!publicKey) {
      return {
        success: false,
        error: 'VAPID public key could not be retrieved from server.',
      }
    }

    const expectedKeyBytes = urlBase64ToUint8Array(publicKey)

    // Check existing subscription; recreate cleanly if its VAPID key does not match
    let subscription = await reg.pushManager.getSubscription()
    let previousEndpoint: string | null = null
    if (subscription && !subscriptionKeyMatches(subscription, expectedKeyBytes)) {
      previousEndpoint = subscription.endpoint
      await subscription.unsubscribe().catch(() => undefined)
      subscription = null
    }

    if (!subscription) {
      subscription = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: expectedKeyBytes as unknown as BufferSource,
      })
    }

    // Send subscription payload to backend
    const subJson = subscription.toJSON()
    const apiRes = await fetch('/api/push/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subscription: subJson,
        previousEndpoint,
        licenseNumber: options?.licenseNumber || null,
        sendWelcome: options?.sendWelcome ?? true,
      }),
    })

    const apiData = await apiRes.json().catch(() => null)
    if (!apiRes.ok) {
      return {
        success: false,
        error: apiData?.error || 'Failed to save push subscription on server.',
      }
    }

    // If the welcome verification immediately returned 404/410, drop the dead local token
    if (apiData?.expired) {
      await subscription.unsubscribe().catch(() => undefined)
      return {
        success: false,
        expired: true,
        welcomeSent: false,
        statusCode: apiData?.statusCode ?? null,
        error:
          apiData?.welcomeError ||
          'This browser could not keep a push subscription active.',
      }
    }

    markPushSynced(subscription.endpoint, options?.licenseNumber)

    return {
      success: true,
      subscription,
      welcomeSent: apiData?.welcomeSent,
      expired: false,
      statusCode: apiData?.statusCode ?? null,
    }
  } catch (err: unknown) {
    const error = err as Error
    console.error('subscribeUserToPush error:', error)
    return { success: false, error: error.message || 'Unknown push subscription error' }
  }
}

/**
 * Validate an existing local subscription on revisit (checks VAPID key match and
 * silently re-syncs licenseNumber / active status with the backend once per session).
 */
export async function syncPushSubscription(
  licenseNumber?: string | null
): Promise<{ active: boolean; recreated?: boolean }> {
  if (!isPushSupported()) return { active: false }
  if (typeof Notification !== 'undefined' && Notification.permission !== 'granted') {
    return { active: false }
  }

  try {
    const reg = await getOrRegisterServiceWorker()
    if (!reg) return { active: false }

    const existing = await reg.pushManager.getSubscription()
    if (!existing) return { active: false }

    const publicKey = await fetchVapidPublicKey()
    if (publicKey) {
      const expectedKeyBytes = urlBase64ToUint8Array(publicKey)
      if (!subscriptionKeyMatches(existing, expectedKeyBytes)) {
        const previousEndpoint = existing.endpoint
        await existing.unsubscribe().catch(() => undefined)
        const fresh = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: expectedKeyBytes as unknown as BufferSource,
        })
        const res = await fetch('/api/push/subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            subscription: fresh.toJSON(),
            previousEndpoint,
            licenseNumber: licenseNumber || null,
            sendWelcome: false,
          }),
        })
        if (res.ok) {
          markPushSynced(fresh.endpoint, licenseNumber)
        }
        return { active: res.ok, recreated: true }
      }
    }

    if (!isPushRecentlySynced(existing.endpoint, licenseNumber)) {
      const res = await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subscription: existing.toJSON(),
          licenseNumber: licenseNumber || null,
          sendWelcome: false,
        }),
      }).catch(() => null)

      if (res && res.ok) {
        markPushSynced(existing.endpoint, licenseNumber)
      }
    }

    return { active: true }
  } catch (err) {
    console.warn('syncPushSubscription error:', err)
    return { active: false }
  }
}

export async function unsubscribeUserFromPush(options?: {
  licenseNumber?: string | null
}): Promise<{ success: boolean; error?: string }> {
  if (!isPushSupported()) return { success: true }

  try {
    const reg = await getOrRegisterServiceWorker()
    if (!reg) return { success: true }

    const subscription = await reg.pushManager.getSubscription()
    if (!subscription) return { success: true }

    // Inform server
    await fetch('/api/push/unsubscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        endpoint: subscription.endpoint,
        licenseNumber: options?.licenseNumber || null,
      }),
    }).catch(() => undefined)

    // Unsubscribe locally
    await subscription.unsubscribe()
    return { success: true }
  } catch (err: unknown) {
    const error = err as Error
    return { success: false, error: error.message }
  }
}

export async function sendTestPushToSelf(): Promise<{ success: boolean; error?: string }> {
  try {
    const sub = await getCurrentPushSubscription()
    if (!sub) {
      return { success: false, error: 'No active push subscription found on this device.' }
    }

    const res = await fetch('/api/push/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subscription: sub.toJSON() }),
    })

    const data = await res.json()
    if (!res.ok) {
      return { success: false, error: data.error || 'Failed to dispatch test notification' }
    }

    return { success: true }
  } catch (err: unknown) {
    const error = err as Error
    return { success: false, error: error.message }
  }
}
