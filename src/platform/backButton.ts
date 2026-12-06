/**
 * Android 物理返回键（P2）
 * 浏览器里没有这个能力，只有 Capacitor 原生壳才有。
 * 处理顺序：后注册的先处理（训练页/弹窗 > 路由栈）。
 * 谁都没接住 → 最小化 App，而不是直接退出（避免训练中误触丢进度）。
 */
export type BackHandler = () => boolean

const handlers: BackHandler[] = []
/** 路由栈兜底：永远最后执行，避免被子组件的 effect 顺序影响 */
let rootHandler: BackHandler | null = null

export function setRootBackHandler(h: BackHandler): () => void {
  rootHandler = h
  return () => {
    if (rootHandler === h) rootHandler = null
  }
}

export function pushBackHandler(h: BackHandler): () => void {
  handlers.push(h)
  return () => {
    const i = handlers.indexOf(h)
    if (i >= 0) handlers.splice(i, 1)
  }
}

/** 供测试与调试用：手动触发一次返回 */
export function dispatchBack(): boolean {
  for (let i = handlers.length - 1; i >= 0; i--) {
    try {
      if (handlers[i]()) return true
    } catch {
      /* 单个 handler 出错不影响其他 */
    }
  }
  // 页面内浮层/训练页都没接住，才轮到路由退栈
  if (rootHandler) {
    try {
      if (rootHandler()) return true
    } catch {
      /* noop */
    }
  }
  return false
}

/* ---------------- 根页面：两次返回退出 ---------------- */
/** 第一次返回时的提示（由 App 注册，用 toast 展示） */
let exitHint: (() => void) | null = null
/** 上一次「没被任何页面接住」的返回时间 */
let lastBackAt = 0
/** 两次返回的间隔上限 */
const EXIT_WINDOW_MS = 2500

export function setExitHintHandler(fn: (() => void) | null): () => void {
  exitHint = fn
  return () => {
    if (exitHint === fn) exitHint = null
  }
}

/** 供测试用 */
export function resetExitState(): void {
  lastBackAt = 0
}

function isNative(): boolean {
  const cap = (window as any).Capacitor
  return !!(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform())
}

let inited = false

export async function initHardwareBack(): Promise<void> {
  if (inited || !isNative()) return
  inited = true
  try {
    const { App } = await import('@capacitor/app')
    await App.addListener('backButton', async () => {
      // 页面/弹窗/路由接住了，就不算「想退出」
      if (dispatchBack()) {
        lastBackAt = 0
        return
      }

      /**
       * 已经在根页面：第一次提示，第二次真退出。
       * 之前是 minimizeApp（回桌面但进程还活着），
       * 而本 App 在电池白名单里，后台会一直占内存。
       */
      const now = Date.now()
      if (now - lastBackAt < EXIT_WINDOW_MS) {
        lastBackAt = 0
        const { exitAppCompletely } = await import('./appExit')
        await exitAppCompletely()
        return
      }
      lastBackAt = now
      exitHint?.()
    })
  } catch {
    /* 插件不可用时静默降级 */
  }
}
