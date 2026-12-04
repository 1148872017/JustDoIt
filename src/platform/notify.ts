/**
 * 通知栏倒计时提醒。
 *
 * 为什么需要它：Android 上应用切后台后 WebView 会暂停 JS，
 * 计时器（setInterval）不再跑，到点时的 playAlarm 根本不会执行。
 * 所以后台的「响铃」只能靠系统通知——用带声音的高优先级渠道补上。
 *
 * 两个容易静默失败的点，这里都做了显式检查：
 * 1. POST_NOTIFICATIONS（Android 13+ 运行时权限）
 * 2. SCHEDULE_EXACT_ALARM（Android 12+ 精确闹钟，需用户单独授权）
 * 任一不满足，schedule 会抛异常；不检查就只能「点了没反应」。
 */
const CHANNEL_ID = 'countdown'
/** res/raw/countdown.wav —— 自带的提示音，不依赖系统铃声 */
const SOUND_RES = 'countdown'
const NOTIFY_ID = 1001
/** 训练结束后「稍后拉伸」的提醒，和倒计时通知分开，互不覆盖 */
const STRETCH_ID = 1002
/** 自检用的测试通知 */
const TEST_ID = 9999

function isNative(): boolean {
  const cap = (window as any).Capacitor
  return !!(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform())
}

/**
 * 注意：Capacitor 的插件对象是 Proxy，不能从 async 函数里 return——
 * Promise 解析时会把它当 thenable 去调 .then()，报 "xxx.then() is not implemented"。
 * 所以每次都内联解构，只把方法调用的结果交出去。
 */
async function getLN() {
  const mod = await import('@capacitor/local-notifications')
  return { LN: mod.LocalNotifications }
}

let channelReady = false
/** 是否真的收到过「切后台」事件——用来验证前后台监听是否生效 */
let sawBackgroundAt = 0

export function markBackground(): void {
  sawBackgroundAt = Date.now()
}

export function backgroundSeenLabel(): string {
  if (!sawBackgroundAt) return '未收到过（说明前后台监听可能没生效）'
  const d = new Date(sawBackgroundAt)
  return `有记录（${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}）`
}

export interface ScheduleResult {
  ok: boolean
  reason?: 'web' | 'no-permission' | 'no-exact-alarm' | 'not-scheduled' | 'error'
  detail?: string
}

/** 申请通知权限（Android 13+ 需要运行时授权）；每次都重查，不缓存 */
export async function ensureNotifyPermission(): Promise<boolean> {
  if (!isNative()) return false
  try {
    const { LN } = await getLN()
    let p = await LN.checkPermissions()
    if (p.display !== 'granted') p = await LN.requestPermissions()
    return p.display === 'granted'
  } catch {
    return false
  }
}

/** 精确闹钟是否被允许（Android 12+ 才需要） */
export async function checkExactAlarm(): Promise<'granted' | 'denied' | 'unknown'> {
  if (!isNative()) return 'unknown'
  try {
    const { LN } = await getLN()
    const st = await LN.checkExactNotificationSetting()
    return st.exact_alarm === 'granted' ? 'granted' : 'denied'
  } catch {
    return 'unknown'
  }
}

/** 跳到系统的「闹钟和提醒」授权页 */
export async function openExactAlarmSetting(): Promise<void> {
  if (!isNative()) return
  try {
    const { LN } = await getLN()
    await LN.changeExactNotificationSetting()
  } catch {
    /* noop */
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

async function schedule(id: number, notice: CountdownNotice, extra?: Record<string, unknown>): Promise<ScheduleResult> {
  if (!isNative()) return { ok: false, reason: 'web' }

  const permitted = await ensureNotifyPermission()
  if (!permitted) return { ok: false, reason: 'no-permission' }

  const exact = await checkExactAlarm()
  if (exact === 'denied') return { ok: false, reason: 'no-exact-alarm' }

  try {
    const { LN } = await getLN()
    await ensureChannel(LN)
    await LN.cancel({ notifications: [{ id }] }).catch(() => {})
    if (notice.at <= Date.now() + 800) return { ok: false, reason: 'not-scheduled', detail: '时间太近' }

    await LN.schedule({
      notifications: [
        {
          id,
          title: notice.title,
          body: notice.body,
          channelId: CHANNEL_ID,
          sound: SOUND_RES,
          smallIcon: 'ic_stat_icon_config_sample',
          extra,
          schedule: { at: new Date(notice.at), allowWhileIdle: true },
        },
      ],
    })

    // 排完立刻确认真的进了系统队列，否则等于没排
    const pending = await LN.getPending()
    const found = pending.notifications.some((n: any) => n.id === id)
    return found ? { ok: true } : { ok: false, reason: 'not-scheduled' }
  } catch (e) {
    return { ok: false, reason: 'error', detail: e instanceof Error ? e.message : String(e) }
  }
}

/** 安排一条到点通知；会先撤掉上一条，保证同一时刻只有一条 */
export async function scheduleCountdown(notice: CountdownNotice): Promise<ScheduleResult> {
  return schedule(NOTIFY_ID, notice)
}

/** 训练段结束后的拉伸提醒（15/20/30 分钟或自定义） */
export async function scheduleStretchReminder(
  at: number,
  sessionId: string,
  minutes: number,
): Promise<ScheduleResult> {
  return schedule(
    STRETCH_ID,
    { at, title: '该拉伸了', body: `休息了 ${minutes} 分钟，回来把剩下的拉伸做完吧` },
    { sessionId, kind: 'stretch' },
  )
}

async function cancelById(id: number): Promise<void> {
  if (!isNative()) return
  try {
    const { LN } = await getLN()
    await LN.cancel({ notifications: [{ id }] })
  } catch {
    /* noop */
  }
}

/** 撤掉待发通知（回到前台、跳过、退出时调用） */
export async function cancelCountdown(): Promise<void> {
  await cancelById(NOTIFY_ID)
}

export async function cancelStretchReminder(): Promise<void> {
  await cancelById(STRETCH_ID)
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

/** 立刻发一条 5 秒后的测试通知，用来验证「到底能不能弹」 */
export async function sendTestNotification(): Promise<ScheduleResult> {
  return schedule(TEST_ID, {
    at: Date.now() + 5000,
    title: '测试通知',
    body: '能看到这条说明通知通道是通的（5 秒后到达）',
  })
}

/** 设置页的「通知自检」：把失败原因摊开，方便定位 */
export async function diagnoseNotifications(): Promise<string> {
  if (!isNative()) return '当前是浏览器环境，不涉及系统通知。'
  const lines: string[] = []
  try {
    const { LN } = await getLN()

    const perm = await LN.checkPermissions()
    lines.push(`通知权限：${perm.display === 'granted' ? '已允许' : '未允许（' + perm.display + '）'}`)

    const exact = await checkExactAlarm()
    lines.push(
      `精确闹钟：${
        exact === 'granted' ? '已允许' : exact === 'denied' ? '未允许（到点提醒会失效）' : '无法检测'
      }`,
    )

    const chans = await LN.listChannels().catch(() => null)
    const mine = chans?.channels?.find((c: any) => c.id === CHANNEL_ID)
    lines.push(`通知渠道：${mine ? '已创建' : '尚未创建（进入训练后自动创建）'}`)

    const pending = await LN.getPending()
    const ids = pending.notifications.map((n: any) => n.id)
    lines.push(`待发通知：${ids.length ? ids.join('、') : '无'}`)
    lines.push(`切后台事件：${backgroundSeenLabel()}`)
  } catch (e) {
    lines.push('检测失败：' + (e instanceof Error ? e.message : String(e)))
  }
  return lines.join('\n')
}
