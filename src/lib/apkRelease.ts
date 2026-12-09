export const ANDROID_APK_CONFIG = {
  version: process.env.NEXT_PUBLIC_ANDROID_APK_VERSION || 'v2.0.0',
  apkUrl:
    process.env.NEXT_PUBLIC_ANDROID_APK_URL ||
    'https://github.com/NischalAcharya060/Nepal-License-Checker/releases/latest/download/Nepal-License-Checker.apk',
  darkApkUrl: process.env.NEXT_PUBLIC_ANDROID_APK_DARK_URL || '',
  releasesPageUrl:
    'https://github.com/NischalAcharya060/Nepal-License-Checker/releases/latest',
} as const

export function isAndroidBrowser(): boolean {
  if (typeof navigator === 'undefined') return false
  return /Android/i.test(navigator.userAgent)
}

export function isIosBrowser(): boolean {
  if (typeof navigator === 'undefined') return false
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  )
}

export function triggerApkDownload(url: string): void {
  if (typeof document === 'undefined') return
  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', '')
  link.rel = 'noopener noreferrer'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}
