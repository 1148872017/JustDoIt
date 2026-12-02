/**
 * 提示音：全部用 WebAudio 合成，不打包音频文件。
 * 好处是零体积、离线可用、可随时调参数。
 */
export type SoundStyle = 'beep' | 'wood' | 'bell' | 'digital' | 'soft'

export const SOUND_STYLES: Array<{ id: SoundStyle; name: string; desc: string }> = [
  { id: 'beep', name: '经典滴声', desc: '短促清晰，最不容易漏听' },
  { id: 'wood', name: '木鱼', desc: '闷一点，夜里不刺耳' },
  { id: 'bell', name: '清脆铃', desc: '带尾音，像健身房的计时器' },
  { id: 'digital', name: '电子音', desc: '方波，老式秒表的感觉' },
  { id: 'soft', name: '轻提示', desc: '音量最低，戴耳机时用' },
]

let ctx: AudioContext | null = null

function getCtx(): AudioContext | null {
  try {
    if (!ctx) {
      const Ctor = window.AudioContext || (window as any).webkitAudioContext
      if (!Ctor) return null
      ctx = new Ctor()
    }
    if (ctx.state === 'suspended') void ctx.resume()
    return ctx
  } catch {
    return null
  }
}

/** 移动端要求首次发声必须在用户手势里，训练页点「开始」时调一下 */
export function primeAudio(): void {
  getCtx()
}

type Wave = OscillatorType

function blip(
  ac: AudioContext,
  opts: {
    freq: number
    to?: number
    dur: number
    type: Wave
    gain: number
    at?: number
  },
): void {
  const t0 = ac.currentTime + (opts.at ?? 0)
  const osc = ac.createOscillator()
  const g = ac.createGain()
  osc.type = opts.type
  osc.frequency.setValueAtTime(opts.freq, t0)
  if (opts.to) osc.frequency.exponentialRampToValueAtTime(Math.max(40, opts.to), t0 + opts.dur)

  g.gain.setValueAtTime(0.0001, t0)
  g.gain.exponentialRampToValueAtTime(opts.gain, t0 + 0.008)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + opts.dur)

  osc.connect(g)
  g.connect(ac.destination)
  osc.start(t0)
  osc.stop(t0 + opts.dur + 0.02)
}

/** 倒计时最后一秒的「嘟」 */
export function playTick(style: SoundStyle): void {
  const ac = getCtx()
  if (!ac) return
  switch (style) {
    case 'wood':
      blip(ac, { freq: 520, to: 240, dur: 0.07, type: 'triangle', gain: 0.3 })
      break
    case 'bell':
      blip(ac, { freq: 1320, dur: 0.22, type: 'sine', gain: 0.18 })
      blip(ac, { freq: 1980, dur: 0.16, type: 'sine', gain: 0.08 })
      break
    case 'digital':
      blip(ac, { freq: 1240, dur: 0.045, type: 'square', gain: 0.12 })
      break
    case 'soft':
      blip(ac, { freq: 660, dur: 0.1, type: 'sine', gain: 0.1 })
      break
    case 'beep':
    default:
      blip(ac, { freq: 880, dur: 0.08, type: 'sine', gain: 0.22 })
      break
  }
}

/** 到点 / 休息结束的连响 */
export function playAlarm(style: SoundStyle, times = 3): void {
  const ac = getCtx()
  if (!ac) return
  for (let i = 0; i < times; i++) {
    const at = i * 0.26
    switch (style) {
      case 'wood':
        blip(ac, { freq: 480, to: 220, dur: 0.09, type: 'triangle', gain: 0.34, at })
        break
      case 'bell':
        blip(ac, { freq: 1320, dur: 0.3, type: 'sine', gain: 0.2, at })
        blip(ac, { freq: 1980, dur: 0.22, type: 'sine', gain: 0.09, at })
        break
      case 'digital':
        blip(ac, { freq: 1240, dur: 0.06, type: 'square', gain: 0.14, at })
        blip(ac, { freq: 930, dur: 0.06, type: 'square', gain: 0.14, at: at + 0.09 })
        break
      case 'soft':
        blip(ac, { freq: 660, dur: 0.14, type: 'sine', gain: 0.12, at })
        break
      case 'beep':
      default:
        blip(ac, { freq: 880, dur: 0.1, type: 'sine', gain: 0.24, at })
        break
    }
  }
}

/** 设置页试听：放一遍「最后 5 秒」的节奏 */
export function previewSound(style: SoundStyle): void {
  const ac = getCtx()
  if (!ac) return
  for (let i = 0; i < 3; i++) {
    window.setTimeout(() => playTick(style), i * 350)
  }
  window.setTimeout(() => playAlarm(style, 2), 1100)
}
