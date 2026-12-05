/**
 * 语音播报（TTS）。
 *
 * 走系统 TTS 引擎（插件封装 android.speech.tts.TextToSpeech），离线、免费。
 * 中文引擎是否可用因机型而异（ColorOS 一般带讯飞语音引擎，但可能没下中文包），
 * 所以这里一律「失败静默」——播不出来也绝不能打断训练。
 *
 * 踩过的坑：Capacitor 的插件对象是 Proxy，不能从 async 函数里直接 return，
 * 否则 Promise 解析时会把它当 thenable 去调 .then()，报
 * "TextToSpeech.then() is not implemented"。必须用对象包一层。
 */

let lastText = ''
let lastAt = 0
/** 缓存探测结果，避免每次播报都查一遍引擎 */
let zhOk: boolean | null = null
/** 系统音色列表缓存：插件返回的顺序按 name 排序，索引就是 speak({voice}) 用的索引 */
let voiceCache: VoiceInfo[] | null = null

export interface VoiceInfo {
  /** 传给 speak 的索引 */
  index: number
  /** 引擎内部名，唯一，用来持久化 */
  uri: string
  /** 展示用短名 */
  label: string
  /** true = 离线音色，false = 需要联网 */
  local: boolean
}

async function getTTS() {
  const mod = await import('@capacitor-community/text-to-speech')
  return { TTS: mod.TextToSpeech }
}

function isNative(): boolean {
  const cap = (window as any).Capacitor
  return Boolean(cap?.isNativePlatform?.())
}

/** 浏览器里退化到 Web Speech API，只为了让开发环境不报错 */
function webSpeak(text: string, rate: number): void {
  try {
    const syn = window.speechSynthesis
    if (!syn) return
    const u = new SpeechSynthesisUtterance(text)
    u.lang = 'zh-CN'
    u.rate = rate
    syn.speak(u)
  } catch {
    /* noop */
  }
}

/**
 * 列出中文音色。
 *
 * 插件把系统 voice 按 name 排序后返回，name 只有「Chinese China」这种笼统标签，
 * 真正区分音色的是 voiceURI（如 cmn-cn-x-ccc-local），所以展示用 URI。
 */
export async function listZhVoices(): Promise<VoiceInfo[]> {
  if (!isNative()) return []
  if (voiceCache) return voiceCache
  try {
    const { TTS } = await getTTS()
    const { voices } = await TTS.getSupportedVoices()
    const out: VoiceInfo[] = []
    voices.forEach((v: any, i: number) => {
      const lang: string = v.lang || ''
      if (!/^zh/i.test(lang)) return
      const uri: string = v.voiceURI || v.name || `voice-${i}`
      out.push({
        index: i,
        uri,
        label: uri.replace(/-(local|network)$/i, ''),
        local: v.localService !== false,
      })
    })
    // 离线优先：联网音色断网就播不出来
    out.sort((a, b) => Number(b.local) - Number(a.local) || a.label.localeCompare(b.label))
    voiceCache = out
    return out
  } catch {
    return []
  }
}

/**
 * 探测中文是否可用。设置页的「试听」会先调这个，
 * 不可用时可以直接提示用户去装语音引擎。
 */
export async function probeTts(): Promise<{ native: boolean; zh: boolean; detail: string }> {
  if (!isNative()) {
    const ok = typeof window !== 'undefined' && 'speechSynthesis' in window
    return { native: false, zh: ok, detail: ok ? '浏览器 Web Speech' : '当前环境不支持' }
  }
  try {
    const { TTS } = await getTTS()
    voiceCache = null
    const { languages } = await TTS.getSupportedLanguages()
    const zh = (languages || []).some((l) => /^zh/i.test(l))
    zhOk = zh
    return {
      native: true,
      zh,
      detail: zh
        ? `支持中文 · ${(languages || []).filter((l) => /^zh/i.test(l)).join(' / ')}（点试听确认语音包已下载）`
        : `引擎不支持中文（共 ${(languages || []).length} 种语言）`,
    }
  } catch (e) {
    zhOk = false
    return { native: true, zh: false, detail: `引擎调用失败：${(e as Error)?.message ?? e}` }
  }
}

/**
 * 说一句话。刻意不返回失败原因——调用方都是「说完就完」的场景，
 * 播报失败不该影响训练流程。
 */
export async function speak(
  text: string,
  opts: { rate?: number; voice?: string } = {},
): Promise<boolean> {
  const clean = text.trim()
  if (!clean) return false

  // 同一句话 400ms 内不重复：effect 抖动时会连着触发两次
  const now = Date.now()
  // 换音色试听时会用同一句话，所以去重键要带上音色
  const key = clean + '|' + (opts.voice ?? '')
  if (key === lastText && now - lastAt < 400) return true
  lastText = key
  lastAt = now

  const rate = Math.max(0.5, Math.min(2, opts.rate ?? 1))

  if (!isNative()) {
    webSpeak(clean, rate)
    return true
  }
  try {
    const { TTS } = await getTTS()
    let voice: number | undefined
    if (opts.voice) {
      const list = await listZhVoices()
      const hit = list.find((v) => v.uri === opts.voice)
      // 音色列表变了（换了引擎）就退回默认，不要报错
      if (hit) voice = hit.index
    }
    await TTS.speak({ text: clean, lang: 'zh-CN', rate, pitch: 1, volume: 1, ...(voice !== undefined ? { voice } : {}) })
    return true
  } catch {
    /**
     * 常见失败：引擎声称支持中文，但语音包没下载（Android 报 -7 Failed to read text）。
     * 训练中一律静默，只有「试听」会把失败暴露给用户。
     */
    return false
  }
}

/** 立刻打断当前播报（离开训练页、切换阶段时用） */
export async function stopTts(): Promise<void> {
  try {
    if (!isNative()) {
      window.speechSynthesis?.cancel()
      return
    }
    const { TTS } = await getTTS()
    await TTS.stop()
  } catch {
    /* noop */
  }
}

/** 中文不可用时，引导用户去系统里装语音引擎（仅 Android 有效） */
export async function openTtsInstall(): Promise<void> {
  if (!isNative()) return
  try {
    const { TTS } = await getTTS()
    await TTS.openInstall()
  } catch {
    /* noop */
  }
}
