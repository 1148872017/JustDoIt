/**
 * 通知栏倒计时提醒。
 *
 * 为什么需要它：Android 上应用切后台后 WebView 会暂停 JS，
 * 计时器（setInterval）不再跑，到点时的 playAlarm 根本不会执行。
 * 所以后台的「响铃」只能靠系统通知——用带声音的高优先级渠道补上。
 */
const CHANNEL_ID = 'countdown'
/** res/raw/countdown.wav —— 自带的提示音，不依赖系统铃声 */
const SOUND_RES = 'countdown'
const NOTIFY_ID = 1001
/** 训练结束后「稍后拉伸」的提醒，和倒计时通知分开，互不覆盖 */
const STRETCH_ID = 1002

function isNative(): boolean {
  const cap = (window as any).Capacitor
  return !!(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform())
}

let channelReady = false
let permitted: boolean | null = null

/**
 * 注意：Capacitor 的插件对象是 Proxy，不能从 async 函数里 return——
 * Promise 解析时会把它当 thenable 去调 .then()，报 "xxx.then() is not implemented"。
 * 所以每次都内联解构，只把方法调用的结果交出去。
 */
async function getLN() {
  const mod = await import('@capacitor/local-notifications')
  return { LN: mod.LocalNotifications }
}

/** 申请通知权限（Android 13+ 需要运行时授权） */
export async function ensureNotifyPermission(): Promise<boolean> {
  if (!isNative()) return false
  if (permitted !== null) return permitted
  try {
    const { LN } = await getLN()
    let p = await LN.checkPermissions()
    if (p.display !== 'granted') p = await LN.requestPermissions()
    permitted = p.display === 'granted'
    return permitted
  } catch {
    permitted = false
    return false
  }
}

/** 建一个带声音的高优先级渠道，否则 Android 8+ 默认静音 */
async function ensureChannel(LN: any): Promise<void> {
  if (channelReady) return
  try {
    await LN.createChannel({
      id: CHANNEL_ID,
      name: '训练计时',
      description: '动作计时与休息结束提醒',
      importance: 5, // IMPORTANCE_HIGH：会响、会弹横幅
      visibility: 1,
      sound: SOUND_RES,
      vibration: true,
      lights: true,
    })
  } catch {
    /* 渠道已存在或平台不支持 */
  }
  channelReady = true
}

export interface CountdownNotice {
  /** 到点时间戳 */
  at: number
  title: string
  body: string
}

/** 安排一条到点通知；会先撤掉上一条，保证同一时刻只有一条 */
export async function scheduleCountdown(notice: CountdownNotice): Promise<void> {
  if (!isNative()) return
  if (!(await ensureNotifyPermission())) return
  try {
    const { LN } = await getLN()
    await ensureChannel(LN)
    await LN.cancel({ notifications: [{ id: NOTIFY_ID }] }).catch(() => {})
    // 太近就不排了，避免立刻弹
    if (notice.at <= Date.now() + 800) return
    await LN.schedule({
      notifications: [
        {
          id: NOTIFY_ID,
          title: notice.title,
          body: notice.body,
          channelId: CHANNEL_ID,
          sound: SOUND_RES,
          smallIcon: 'ic_launcher',
          schedule: { at: new Date(notice.at), allowWhileIdle: true },
        },
      ],
    })
  } catch {
    /* 排不上就算了，前台还有声音兜底 */
  }
}

/** 撤掉待发通知（回到前台、跳过、退出时调用） */
export async function cancelCountdown(): Promise<void> {
  if (!isNative()) return
  try {
    const { LN } = await getLN()
    await LN.cancel({ notifications: [{ id: NOTIFY_ID }] })
  } catch {
    /* noop */
  }
}

/** 训练段结束后的拉伸提醒（15/20/30 分钟或自定义） */
export async function scheduleStretchReminder(at: number, sessionId: string, minutes: number): Promise<void> {
  if (!isNative()) return
  if (!(await ensureNotifyPermission())) return
  try {
    const { LN } = await getLN()
    await ensureChannel(LN)
    await LN.cancel({ notifications: [{ id: STRETCH_ID }] }).catch(() => {})
    if (at <= Date.now() + 800) return
    await LN.schedule({
      notifications: [
        {
          id: STRETCH_ID,
          title: '该拉伸了',
          body: `休息了 ${minutes} 分钟，回来把剩下的拉伸做完吧`,
          channelId: CHANNEL_ID,
          sound: SOUND_RES,
          smallIcon: 'ic_launcher',
          extra: { sessionId, kind: 'stretch' },
          schedule: { at: new Date(at), allowWhileIdle: true },
        },
      ],
    })
  } catch {
    /* noop */
  }
}

export async function cancelStretchReminder(): Promise<void> {
  if (!isNative()) return
  try {
    const { LN } = await getLN()
    await LN.cancel({ notifications: [{ id: STRETCH_ID }] })
  } catch {
    /* noop */
  }
}

/** 用户点通知进来时，取出会话 id */
export async function onStretchReminderTap(handler: (sessionId: string) => void): Promise<() => void> {
  if (!isNative()) return () => {}
  try {
    const { LN } = await getLN()
    const h = await LN.addListener('localNotificationActionPerformed', (action: any) => {
      const extra = action?.notification?.extra
      if (extra?.kind === 'stretch' && extra?.sessionId) handler(String(extra.sessionId))
    })
    return () => void h.remove()
  } catch {
    return () => {}
  }
}
