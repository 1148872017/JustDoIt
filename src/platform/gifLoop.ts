/**
 * 让 GIF 无限循环。
 *
 * <img> 无法控制循环次数——它由文件里的 Netscape2.0 扩展决定。
 * 有些动图导出时 loop=1（只播一次），在训练界面里就"卡住"了。
 * 这里直接改字节：找到扩展块把 loop 改成 0（无限），没有就插一个。
 */
const SIG = [0x21, 0xff, 0x0b, 0x4e, 0x45, 0x54, 0x53, 0x43, 0x41, 0x50, 0x45, 0x32, 0x2e, 0x30, 0x03, 0x01]

function isGif(buf: Uint8Array): boolean {
  return buf.length > 13 && buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46
}

export async function forceGifLoop(blob: Blob): Promise<Blob> {
  try {
    if (!/gif/i.test(blob.type) && blob.size === 0) return blob
    const buf = new Uint8Array(await blob.arrayBuffer())
    if (!isGif(buf)) return blob

    // 已有扩展：把 loop 改成 0
    for (let i = 0; i + SIG.length + 3 <= buf.length; i++) {
      let match = true
      for (let j = 0; j < SIG.length; j++) {
        if (buf[i + j] !== SIG[j]) {
          match = false
          break
        }
      }
      if (!match) continue
      const lo = i + SIG.length
      if (buf[lo] === 0 && buf[lo + 1] === 0) return blob // 本来就无限
      buf[lo] = 0
      buf[lo + 1] = 0
      return new Blob([buf], { type: 'image/gif' })
    }

    // 没有扩展：插在全局色表之后
    const packed = buf[10]
    const gctFlag = (packed & 0x80) !== 0
    const gctSize = gctFlag ? 3 * Math.pow(2, (packed & 0x07) + 1) : 0
    const insertAt = 13 + gctSize
    if (insertAt >= buf.length) return blob
    const block = new Uint8Array([...SIG, 0x00, 0x00, 0x00])
    const out = new Uint8Array(buf.length + block.length)
    out.set(buf.subarray(0, insertAt), 0)
    out.set(block, insertAt)
    out.set(buf.subarray(insertAt), insertAt + block.length)
    return new Blob([out], { type: 'image/gif' })
  } catch {
    return blob
  }
}
