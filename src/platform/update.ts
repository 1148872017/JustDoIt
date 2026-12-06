/**
 * 版本检查 / 在线升级。
 *
 * 仓库是公开的，所以不需要任何密钥：
 *   1. 优先读 GitHub Releases 的最新一条（能拿到 tag、更新说明、APK 下载地址）
 *   2. 没有 Release 时退回到仓库根目录的 update.json
 *
 * 只做「检查 + 打开下载页」，不在 App 内静默安装——
 * WebView 没有安装 APK 的能力，静默升级需要额外写原生 FileProvider + Intent，
 * 而且用户也看不到安装包从哪来。走系统浏览器下载安装更透明。
 */

/** 改成你自己的仓库；换仓库只改这一行 */
export const REPO = 'CestBonLemonTea/JustDoIt'

const API_LATEST = `https://api.github.com/repos/${REPO}/releases/latest`
const RAW_JSON = `https://raw.githubusercontent.com/${REPO}/main/update.json`

export interface UpdateInfo {
  /** 纯版本号，如 1.10.0 */
  version: string
  /** 打开后能下载的地址（优先 APK 直链，没有就用 Release 页） */
  url: string
  /** 更新说明 */
  notes: string
}

function parseVer(v: string): number[] {
  return v
    .replace(/^v/i, '')
    .split(/[.\-+\s]/)
    .slice(0, 3)
    .map((n) => parseInt(n, 10) || 0)
}

/** a 是否比 b 新 */
export function isNewer(a: string, b: string): boolean {
  const x = parseVer(a)
  const y = parseVer(b)
  for (let i = 0; i < 3; i++) {
    if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0)
  }
  return false
}

/** 更新说明里常有 markdown 标记，弹窗里不渲染，去掉井号免得难看 */
function cleanNotes(v: unknown): string {
  return String(v ?? '')
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, 600)
}

async function fetchJson(url: string, ms = 8000): Promise<any | null> {
  try {
    const ctrl = new AbortController()
    const timer = window.setTimeout(() => ctrl.abort(), ms)
    const res = await fetch(url, {
      signal: ctrl.signal,
      // 别让 WebView 拿旧缓存
      cache: 'no-store',
      headers: { Accept: 'application/vnd.github+json' },
    })
    window.clearTimeout(timer)
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

/**
 * 检查有没有新版本。
 * 返回 latest = null 表示已是最新；error 只在「两个来源都拿不到」时才有值。
 */
export async function checkUpdate(current: string): Promise<{ latest: UpdateInfo | null; error?: string }> {
  /**
   * 两个来源同时查，取版本更高的那条。
   *
   * 不能「Releases 查到了就不看 update.json」——那样只要存在一个旧 Release，
   * update.json 里的新版本就永远读不到（之前的写法就有这个毛病）。
   */
  const [rel, js] = await Promise.all([
    fetchJson(API_LATEST),
    fetchJson(`${RAW_JSON}?t=${Date.now()}`),
  ])

  const candidates: UpdateInfo[] = []

  if (rel && rel.tag_name) {
    const asset = Array.isArray(rel.assets)
      ? rel.assets.find((a: any) => /\.apk$/i.test(a?.name || ''))
      : null
    candidates.push({
      version: String(rel.tag_name).replace(/^v/i, ''),
      // 有附件就用附件直链，没有就先借用 update.json 里的地址
      url: asset?.browser_download_url || String(js?.url || ''),
      notes: cleanNotes(rel.body ?? js?.notes),
    })
  }

  if (js && js.version) {
    candidates.push({
      version: String(js.version).replace(/^v/i, ''),
      url: String(js.url || ''),
      notes: cleanNotes(js.notes),
    })
  }

  if (!candidates.length) {
    return { latest: null, error: '拿不到版本信息（检查网络，或仓库还不是公开状态）' }
  }

  // 版本高的排前面；同版本时保留先出现的（Release 那条，url 更可靠）
  candidates.sort((a, b) => (isNewer(a.version, b.version) ? -1 : isNewer(b.version, a.version) ? 1 : 0))
  const best = candidates[0]

  if (!isNewer(best.version, current)) return { latest: null }

  return {
    latest: {
      ...best,
      url: best.url || (rel?.html_url as string) || `https://github.com/${REPO}/releases`,
    },
  }
}

/** 用系统浏览器打开下载页 —— WebView 里直接跳转会把这个 App 顶掉 */
export async function openDownloadPage(url: string): Promise<void> {
  try {
    const cap = (window as any).Capacitor
    if (cap?.isNativePlatform?.()) {
      const { Browser } = await import('@capacitor/browser')
      await Browser.open({ url })
      return
    }
  } catch {
    /* 插件不可用时走下面的兜底 */
  }
  window.open(url, '_blank', 'noopener')
}
