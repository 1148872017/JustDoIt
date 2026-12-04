import React, { useRef, useState } from 'react'
import { useApp } from '../../data/store'
import { MAX_BG_BYTES, MAX_GIF_BYTES, mbLabel } from '../../data/store'
import { Slider, Toggle, BackFab, Overlay } from '../components'
import { THEME_PRESETS, accentOf, bgOf, mix, rgba } from '../../theme/theme'

export function PersonalizePage({ onBack }: { onBack: () => void }) {
  const { data, updatePersonalization, uploadAsset, clearAsset, recoverAsset, bgUrl, gifUrl, showToast } = useApp()
  const p = data.settings.personalization
  const bgInput = useRef<HTMLInputElement>(null)
  // 图片加载失败时只自愈一次，成功后复位，避免死循环
  const triedRef = useRef<Record<string, boolean>>({})
  /** 正在裁切的目标：bg 或 gif */
  const [cropKind, setCropKind] = useState<'bg' | 'gif' | null>(null)
  const onImgError = (kind: 'bg' | 'gif') => {
    if (triedRef.current[kind]) return
    triedRef.current[kind] = true
    void recoverAsset(kind)
  }
  const gifInput = useRef<HTMLInputElement>(null)

  const accent = accentOf(p)
  const bgColor = bgOf(p)
  const surfaceAlpha = Math.max(0.06, Math.min(1, p.surfaceOpacity / 100))
  const btnAlpha = Math.max(0.4, Math.min(1, p.buttonOpacity / 100))

  const cropUrl = cropKind === 'bg' ? bgUrl : cropKind === 'gif' ? gifUrl : null
  const cropX = cropKind === 'gif' ? p.gifPosX : p.bgPosX
  const cropY = cropKind === 'gif' ? p.gifPosY : p.bgPosY

  return (
    <div className="screen">
      <BackFab onClick={onBack} />
      <div className="topbar with-fab">
        <div>
          <div className="sub">外观</div>
          <h1>个性化</h1>
        </div>
      </div>

      {/* 实时预览 */}
      <div className="preview-card" style={{ background: bgColor }}>
        {bgUrl && (
          <div
            className="preview-bg"
            style={{
              backgroundImage: `url("${bgUrl}")`,
              opacity: p.bgOpacity / 100,
              filter: `blur(${p.bgBlur}px)`,
            }}
          />
        )}
        <div className="preview-inner">
          <div className="preview-panel" style={{ background: rgba('#141417', surfaceAlpha) }}>
            <div className="preview-row1">
              <span className="preview-tag" style={{ color: accent, background: rgba(accent, 0.14) }}>
                💪 训练
              </span>
              <span className="preview-set">第 1 / 3 组</span>
            </div>
            <div className="preview-title">平板支撑</div>
            {gifUrl && p.gifMode ? (
              <img className="preview-gif" src={gifUrl} alt="" style={{ opacity: p.gifOpacity / 100 }} />
            ) : (
              <div className="preview-num" style={{ color: accent }}>
                30<span>秒</span>
              </div>
            )}
            <div
              className="preview-btn"
              style={{
                background: `linear-gradient(180deg, ${rgba(mix(accent, '#ffffff', 0.16), btnAlpha)}, ${rgba(accent, btnAlpha)})`,
              }}
            >
              开 始
            </div>
          </div>
        </div>
      </div>

      <div className="section-title">主题</div>
      <div className="setting-group">
        <div className="theme-grid">
          {THEME_PRESETS.map((t) => (
            <button
              key={t.id}
              className={`theme-swatch ${p.themeId === t.id ? 'active' : ''}`}
              onClick={() => void updatePersonalization({ themeId: t.id })}
            >
              <span className="dot" style={{ background: t.accent }} />
              {t.name}
            </button>
          ))}
          <button
            className={`theme-swatch ${p.themeId === 'custom' ? 'active' : ''}`}
            onClick={() => void updatePersonalization({ themeId: 'custom' })}
          >
            <span
              className="dot"
              style={{ background: 'conic-gradient(#ff6a2b,#f472b6,#4f8dff,#34d399,#ff6a2b)' }}
            />
            自定义
          </button>
        </div>
        {p.themeId === 'custom' && (
          <div className="setting-item" style={{ borderTop: '1px solid var(--line)' }}>
            <div>
              <div className="label">主色</div>
              <div className="desc">按钮、进度、高亮都跟随这个颜色</div>
            </div>
            <input
              type="color"
              value={p.accent}
              onChange={(e) => void updatePersonalization({ accent: e.target.value })}
              style={{ width: 52, height: 38, padding: 2, borderRadius: 10 }}
            />
          </div>
        )}
      </div>

      <div className="section-title">背景底图</div>
      <div className="setting-group">
        <div className="setting-item" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
          <div className="row">
            <div>
              <div className="label">自定义底图</div>
              <div className="desc">仅支持静态图片（JPG / PNG / WebP），≤{mbLabel(MAX_BG_BYTES)}。图片保存在本机</div>
            </div>
            {bgUrl && (
              <button
                className="pill"
                onClick={() => void clearAsset('bg')}
                style={{ color: 'var(--red)' }}
              >
                移除
              </button>
            )}
          </div>
          <div className="thumb">
            {bgUrl ? (
              <img
                src={bgUrl}
                alt="底图预览"
                onError={() => onImgError('bg')}
                onLoad={() => {
                  triedRef.current.bg = false
                }}
              />
            ) : (
              '还没有底图'
            )}
          </div>
          <div className="upload-row">
            <button className="btn secondary" onClick={() => bgInput.current?.click()}>
              {bgUrl ? '更换图片' : '上传图片'}
            </button>
            {bgUrl && (
              <button className="btn ghost" onClick={() => setCropKind('bg')}>
                调整显示区域
              </button>
            )}
          </div>
          <input
            ref={bgInput}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/avif"
            style={{ display: 'none' }}
            onChange={async (e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (!f) return
              if (f.size > MAX_BG_BYTES) {
                showToast('图片超过 8MB，先压缩一下')
                return
              }
              await uploadAsset('bg', f)
            }}
          />
        </div>

        <div className="setting-item" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}>
          <div className="row">
            <span className="label" style={{ marginBottom: 0 }}>
              底图不透明度
            </span>
          </div>
          <Slider value={p.bgOpacity} onChange={(v) => void updatePersonalization({ bgOpacity: v })} />
        </div>

        <div className="setting-item" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}>
          <div className="row">
            <span className="label" style={{ marginBottom: 0 }}>
              底图模糊
            </span>
          </div>
          <Slider
            value={p.bgBlur}
            min={0}
            max={24}
            suffix="px"
            onChange={(v) => void updatePersonalization({ bgBlur: v })}
          />
        </div>
      </div>

      <div className="section-title">组件透明度</div>
      <div className="setting-group">
        <div className="setting-item" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}>
          <div className="row">
            <div>
              <div className="label">卡片 / 面板</div>
              <div className="desc">越低越透，能看见底图</div>
            </div>
          </div>
          <Slider
            value={p.surfaceOpacity}
            min={0}
            onChange={(v) => void updatePersonalization({ surfaceOpacity: v })}
          />
        </div>
        <div className="setting-item" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}>
          <div className="row">
            <div>
              <div className="label">主按钮</div>
              <div className="desc">只影响按钮底色，文字始终清晰</div>
            </div>
          </div>
          <Slider
            value={p.buttonOpacity}
            min={40}
            onChange={(v) => void updatePersonalization({ buttonOpacity: v })}
          />
        </div>
      </div>

      <div className="section-title">训练动图（GIF）</div>
      <div className="setting-group">
        <div className="setting-item">
          <div>
            <div className="label">GIF 训练界面</div>
            <div className="desc">
              开启后训练页中间换成你的动图，倒计时与组数移到右上角
            </div>
          </div>
          <Toggle
            checked={p.gifMode && !!gifUrl}
            onChange={(v) => {
              if (v && !gifUrl) {
                showToast('先上传一个 GIF')
                gifInput.current?.click()
                return
              }
              void updatePersonalization({ gifMode: v })
            }}
          />
        </div>

        <div className="setting-item" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
          <div className="row">
            <div>
              <div className="label">动图文件</div>
              <div className="desc">支持 .gif，≤{mbLabel(MAX_GIF_BYTES)}。文件越大越吃内存</div>
            </div>
            {gifUrl && (
              <button className="pill" onClick={() => void clearAsset('gif')} style={{ color: 'var(--red)' }}>
                移除
              </button>
            )}
          </div>
          <div className="thumb">
            {gifUrl ? (
              <img
                src={gifUrl}
                alt="GIF 预览"
                onError={() => onImgError('gif')}
                onLoad={() => {
                  triedRef.current.gif = false
                }}
              />
            ) : (
              '还没有 GIF'
            )}
          </div>
          <div className="upload-row">
            <button className="btn secondary" onClick={() => gifInput.current?.click()}>
              {gifUrl ? '更换 GIF' : '上传 GIF'}
            </button>
            {gifUrl && (
              <button className="btn ghost" onClick={() => setCropKind('gif')}>
                调整显示区域
              </button>
            )}
          </div>
          <input
            ref={gifInput}
            type="file"
            accept="image/gif"
            style={{ display: 'none' }}
            onChange={async (e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (!f) return
              if (f.size > MAX_GIF_BYTES) {
                showToast(`GIF 超过 ${mbLabel(MAX_GIF_BYTES)}，先压缩一下`)
                return
              }
              const ok = await uploadAsset('gif', f)
              if (ok) void updatePersonalization({ gifMode: true })
            }}
          />
        </div>

        <div className="setting-item" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}>
          <div className="row">
            <span className="label" style={{ marginBottom: 0 }}>
              动图不透明度
            </span>
          </div>
          <Slider
            value={p.gifOpacity}
            min={30}
            onChange={(v) => void updatePersonalization({ gifOpacity: v })}
          />
        </div>
      </div>

      <div className="hint">
        个性化只影响外观，不改动训练数据。
        <br />
        底图与 GIF 存在本机 IndexedDB，清空数据时一并删除。
      </div>
      <CropModal
        open={cropKind !== null}
        url={cropUrl ?? null}
        x={cropX ?? 50}
        y={cropY ?? 50}
        zoom={cropKind === 'gif' ? p.gifZoom : p.bgZoom}
        onClose={() => setCropKind(null)}
        onSave={(nx, ny, nz) => {
          void updatePersonalization(
            cropKind === 'gif'
              ? { gifPosX: nx, gifPosY: ny, gifZoom: nz }
              : { bgPosX: nx, bgPosY: ny, bgZoom: nz },
          )
          setCropKind(null)
          showToast('显示区域已保存')
        }}
      />
    </div>
  )
}

/** 拖动选取显示区域：用 object-position 的百分比实现，不用真的裁图 */
function CropModal({
  open,
  url,
  x,
  y,
  zoom,
  onClose,
  onSave,
}: {
  open: boolean
  url: string | null
  x: number
  y: number
  zoom: number
  onClose: () => void
  onSave: (x: number, y: number, zoom: number) => void
}) {
  const [px, setPx] = useState(x)
  const [py, setPy] = useState(y)
  const [z, setZ] = useState(zoom)
  const [nat, setNat] = useState({ w: 0, h: 0 })
  const frameRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<{ sx: number; sy: number; ox: number; oy: number; rx: number; ry: number } | null>(null)

  React.useEffect(() => {
    if (open) {
      setPx(x)
      setPy(y)
      setZ(zoom)
    }
  }, [open, x, y, zoom])

  if (!open || !url) return null

  const clamp = (v: number) => Math.max(0, Math.min(100, v))

  /**
   * 拖动 1:1 映射：
   * object-fit: cover 下图片实际渲染尺寸 = max(框宽/图宽, 框高/图高) * 图尺寸 * 缩放，
   * 可平移范围 = 渲染尺寸 - 框尺寸。只有按这个范围换算，手指移动才和图片移动一致。
   */
  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    if (!nat.w || !nat.h) return
    const base = Math.max(rect.width / nat.w, rect.height / nat.h) * z
    const rx = Math.max(1, nat.w * base - rect.width)
    const ry = Math.max(1, nat.h * base - rect.height)
    dragRef.current = { sx: e.clientX, sy: e.clientY, ox: px, oy: py, rx, ry }
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current
    if (!d) return
    setPx(clamp(d.ox - ((e.clientX - d.sx) / d.rx) * 100))
    setPy(clamp(d.oy - ((e.clientY - d.sy) / d.ry) * 100))
  }

  const stop = () => {
    dragRef.current = null
  }

  return (
    <Overlay>
      <div className="modal-mask" onClick={onClose}>
        <div className="modal" onClick={(e) => e.stopPropagation()}>
          <div className="modal-title">调整显示区域</div>
          <div className="body">拖动移动、滑块缩放，选好点保存</div>
          <div
            className="crop-frame"
            ref={frameRef}
            style={{ aspectRatio: `${window.innerWidth} / ${window.innerHeight}` }}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={stop}
            onPointerCancel={stop}
          >
            <img
              src={url}
              alt=""
              draggable={false}
              onLoad={(e) => {
                const img = e.currentTarget
                setNat({ w: img.naturalWidth, h: img.naturalHeight })
              }}
              style={{
                objectPosition: `${px}% ${py}%`,
                transform: `scale(${z})`,
                transformOrigin: `${px}% ${py}%`,
              }}
            />
          </div>
          <div className="crop-zoom">
            <span className="cz-label">缩放</span>
            <Slider
              value={Math.round(z * 100)}
              min={100}
              max={300}
              onChange={(v) => setZ(v / 100)}
              suffix="%"
            />
          </div>
          <div className="crop-actions">
            <button
              className="btn secondary"
              onClick={() => {
                setPx(50)
                setPy(50)
                setZ(1)
              }}
            >
              居中还原
            </button>
            <button className="btn primary" onClick={() => onSave(Math.round(px), Math.round(py), Math.round(z * 100) / 100)}>
              保存
            </button>
          </div>
        </div>
      </div>
    </Overlay>
  )
}
