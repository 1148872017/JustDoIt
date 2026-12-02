/**
 * 文件保存：Web 走浏览器下载，Android 走「写缓存 + 系统分享」。
 *
 * 为什么不能只用 a[download]：Capacitor 的 WebView 没有注册 DownloadListener，
 * blob 链接的下载会被静默丢弃——点了没反应，文件也不落地。
 */
function isNative(): boolean {
  const cap = (window as any).Capacitor
  return !!(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform())
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = String(reader.result || '')
      resolve(result.slice(result.indexOf(',') + 1))
    }
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

/** 浏览器下载 */
function webDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export interface SaveResult {
  ok: boolean
  /** 原生端落地后的路径 */
  path?: string
  /** web=浏览器下载，share=已拉起系统分享面板 */
  mode?: 'web' | 'share'
  error?: string
}

export async function saveBlob(data: BlobPart, filename: string, mime: string): Promise<SaveResult> {
  const blob = new Blob([data], { type: mime })

  if (!isNative()) {
    webDownload(blob, filename)
    return { ok: true, mode: 'web' }
  }

  try {
    const { Filesystem, Directory } = await import('@capacitor/filesystem')
    const base64 = await blobToBase64(blob)
    // 写进应用缓存目录：不需要任何存储权限
    const written = await Filesystem.writeFile({
      path: filename,
      data: base64,
      directory: Directory.Cache,
      recursive: true,
    })

    // 弹系统分享面板，用户可以存到「文件」、发微信、传网盘
    let shared = false
    try {
      const { Share } = await import('@capacitor/share')
      await Share.share({ title: filename, url: written.uri, dialogTitle: '保存或分享' })
      shared = true
    } catch {
      /* 没有分享目标，退回只给路径 */
    }

    return { ok: true, path: written.uri, mode: shared ? 'share' : 'web' }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : '保存失败' }
  }
}

export function saveHint(res: SaveResult, filename: string): string {
  if (!res.ok) return '导出失败：' + (res.error ?? '未知错误')
  if (res.mode === 'share') return '已生成「' + filename + '」，在分享面板选「保存到文件」即可存到手机'
  if (res.path) return '已保存到：' + res.path
  return '已下载到浏览器的下载目录'
}

/** 静态提示：点下载之前就告诉用户文件会去哪 */
export function saveLocationHint(): string {
  return isNative()
    ? '下载后会弹出系统分享面板，选「保存到文件」即可存到手机'
    : '下载后保存在浏览器的默认下载目录（通常是「下载」文件夹）'
}
