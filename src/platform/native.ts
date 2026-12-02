/**
 * 平台适配层：震动 / 屏幕常亮 / 提示音。
 * 现在走 Web API；将来接 Capacitor 时只改这一层，业务代码不动。
 */
type AnyWindow = Window & {
  Capacitor?: {
    isNativePlatform?: () => boolean
    Plugins?: Record<string, any>
  }
}

const w = window as AnyWindow

function capacitorPlugin<T = any>(name: string): T | null {
  try {
    if (w.Capacitor?.isNativePlatform?.() && w.Capacitor.Plugins?.[name]) {
      return w.Capacitor.Plugins[name] as T
    }
  } catch {
    /* noop */
  }
  return null
}

export const VIBRATE_SAFETY_MS = 60_000

let vibrateTimer: number | null = null
let vibrateStopAt = 0

export const haptics = {
  supported(): boolean {
    return typeof navigator !== 'undefined' && 'vibrate' in navigator
  },

  /** 单次短震（跳过/完成/长按反馈） */
  tap(ms = 30): void {
    const native = capacitorPlugin<{ impact: (o: any) => Promise<void> }>('Haptics')
    if (native) {
      void native.impact({ style: 'MEDIUM' })
      return
    }
    try {
      navigator.vibrate?.(ms)
    } catch {
      /* noop */
    }
  },

  /** 休息到点的节奏震动 [0,200,100,200,100,200] */
  alarmPattern(): void {
    const native = capacitorPlugin<{ vibrate: (o: any) => Promise<void> }>('Haptics')
    if (native) {
      void native.vibrate({ duration: 600 })
      return
    }
    try {
      navigator.vibrate?.([0, 200, 100, 200, 100, 200])
    } catch {
      /* noop */
    }
  },

  /** 持续震动（动作到点），60 秒安全上限 */
  startContinuous(pattern: number[] = [400, 220], capMs = VIBRATE_SAFETY_MS): void {
    this.stop()
    vibrateStopAt = Date.now() + capMs
    const loop = () => {
      if (Date.now() >= vibrateStopAt) {
        this.stop()
        return
      }
      try {
        navigator.vibrate?.(pattern)
      } catch {
        /* noop */
      }
    }
    loop()
    vibrateTimer = window.setInterval(loop, pattern.reduce((a, b) => a + b, 0) + 20)
  },

  stop(): void {
    if (vibrateTimer !== null) {
      window.clearInterval(vibrateTimer)
      vibrateTimer = null
    }
    try {
      navigator.vibrate?.(0)
    } catch {
      /* noop */
    }
  },
}

export const keepAwake = {
  async on(): Promise<void> {
    const native = capacitorPlugin<{ keepAwake: () => Promise<void> }>('KeepAwake')
    if (native) {
      try {
        await native.keepAwake()
      } catch {
        /* noop */
      }
      return
    }
    const nav = navigator as Navigator & { wakeLock?: { request: (t: string) => Promise<any> } }
    try {
      await nav.wakeLock?.request('screen')
    } catch {
      /* 不支持就交给系统 */
    }
  },
  async off(): Promise<void> {
    const native = capacitorPlugin<{ allowSleep: () => Promise<void> }>('KeepAwake')
    if (native) {
      try {
        await native.allowSleep()
      } catch {
        /* noop */
      }
    }
  },
}

let audioCtx: AudioContext | null = null

/** 提示音，默认关闭（决策五） */
export function beep(times = 1): void {
  try {
    const Ctx = window.AudioContext || (window as any).webkitAudioContext
    if (!Ctx) return
    audioCtx = audioCtx ?? new Ctx()
    const ctx = audioCtx
    for (let i = 0; i < times; i++) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = 880
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.28)
      gain.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + i * 0.28 + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.28 + 0.22)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(ctx.currentTime + i * 0.28)
      osc.stop(ctx.currentTime + i * 0.28 + 0.24)
    }
  } catch {
    /* noop */
  }
}
