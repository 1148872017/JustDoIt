/**
 * 彻底退出 App。
 *
 * 为什么要自己写：Capacitor 的 `App.exitApp()` 只调 Activity.finish()，
 * 进程会留在后台缓存里。本 App 在电池优化白名单里，缓存进程可能很久不被回收，
 * 所以走原生插件补一刀 `Process.killProcess()`，真正释放内存。
 */
export async function exitAppCompletely(): Promise<void> {
  const cap = (window as any).Capacitor
  if (cap?.isNativePlatform?.()) {
    try {
      const { registerPlugin } = await import('@capacitor/core')
      const P = registerPlugin<any>('AppControl')
      await P.exit()
      return
    } catch {
      /* 插件不可用时退回 Capacitor 的退出 */
    }
    try {
      const { App } = await import('@capacitor/app')
      await App.exitApp()
    } catch {
      /* noop */
    }
    return
  }
  // 浏览器里没法退出，交给调用方处理
}
