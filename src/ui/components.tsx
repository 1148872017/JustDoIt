import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Tag } from '../domain/types'
import { TAG_META } from '../domain/types'
import { pushBackHandler } from '../platform/backButton'

/**
 * 把浮层挂到 .app 上（而不是页面里）。
 * 原因：.screen 是滚动容器，absolute 定位的遮罩会跟着内容滚出视野，
 * 表现为「点了按钮没反应，但弹窗其实开着」。
 */
export function Overlay({ children }: { children: React.ReactNode }) {
  const [host, setHost] = useState<HTMLElement | null>(null)
  useEffect(() => {
    setHost(document.getElementById('app-root'))
  }, [])
  if (!host) return null
  return createPortal(children, host)
}

/* ------------------------------- 环形进度 ------------------------------- */

export function Ring({
  ratio,
  size = 180,
  stroke = 10,
  color = 'var(--accent)',
  track = 'rgba(255,255,255,.12)',
  children,
  glow = false,
}: {
  ratio: number
  size?: number
  stroke?: number
  color?: string
  track?: string
  children?: React.ReactNode
  glow?: boolean
}) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const clamped = Math.max(0, Math.min(1, ratio))
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - clamped)}
          style={{
            transition: 'stroke-dashoffset .25s linear',
            filter: glow ? `drop-shadow(0 0 10px ${color})` : undefined,
          }}
        />
      </svg>
      <div className="ring-content">{children}</div>
    </div>
  )
}

/* -------------------------------- 标签 -------------------------------- */

export function TagChip({ tag, count }: { tag: Tag; count?: number }) {
  const meta = TAG_META[tag]
  return (
    <span className="tag-chip" style={{ color: meta.color, background: meta.bg }}>
      <span className="tag-emoji">{meta.emoji}</span>
      {tag}
      {count !== undefined && <b>{count}</b>}
    </span>
  )
}

/* ------------------------------- 基础控件 ------------------------------- */

export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  label?: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`toggle ${checked ? 'on' : ''}`}
      onClick={() => onChange(!checked)}
    >
      <span className="knob" />
    </button>
  )
}

export function Segmented<T extends string | number>({
  value,
  options,
  onChange,
}: {
  value: T
  options: Array<{ value: T; label: string }>
  onChange: (v: T) => void
}) {
  return (
    <div className="segmented">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          className={o.value === value ? 'active' : ''}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Slider({
  value,
  min = 0,
  max = 100,
  step = 1,
  onChange,
  suffix = '%',
}: {
  value: number
  min?: number
  max?: number
  step?: number
  onChange: (v: number) => void
  suffix?: string
}) {
  const pct = max === min ? 0 : ((value - min) / (max - min)) * 100
  return (
    <div className="slider-row">
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ ['--pct' as string]: `${pct}%` } as React.CSSProperties}
      />
      <span className="slider-value">
        {value}
        {suffix}
      </span>
    </div>
  )
}

export function Modal({  open,
  title,
  children,
  onClose,
}: {
  open: boolean
  title?: string
  children: React.ReactNode
  onClose?: () => void
}) {
  /**
   * 物理返回键：弹窗打开时先关弹窗，而不是直接把整个页面退掉。
   * 之前只有训练页自己处理，裁切图片那种页面内弹窗按返回会直接跳回设置根目录。
   */
  useEffect(() => {
    if (!open || !onClose) return
    return pushBackHandler(() => {
      onClose()
      return true
    })
  }, [open, onClose])

  if (!open) return null
  return (
    <Overlay>
      <div className="modal-mask" onClick={onClose}>
        <div className="modal" onClick={(e) => e.stopPropagation()}>
          {title && <div className="modal-title">{title}</div>}
          {children}
        </div>
      </div>
    </Overlay>
  )
}

export function Toast({ message }: { message: string | null }) {
  if (!message) return null
  return <div className="toast">{message}</div>
}

/** 悬浮返回键：吸顶在滚动容器顶部，永远可点（不随内容滚走） */
export function BackFab({ onClick, label = '返回' }: { onClick: () => void; label?: string }) {
  return (
    <div className="fab-layer">
      <button className="back-fab" onClick={onClick} aria-label={label}>
        ←
      </button>
    </div>
  )
}

/** 长按按钮：500ms 触发，带震动反馈（5.4） */
export function LongPressButton({
  onLongPress,
  className,
  children,
  duration = 500,
}: {
  onLongPress: () => void
  className?: string
  children: React.ReactNode
  duration?: number
}) {
  const timer = useRef<number | null>(null)
  const [pressing, setPressing] = useState(false)

  const start = () => {
    setPressing(true)
    timer.current = window.setTimeout(() => {
      timer.current = null
      setPressing(false)
      onLongPress()
    }, duration)
  }
  const clear = () => {
    setPressing(false)
    if (timer.current) {
      window.clearTimeout(timer.current)
      timer.current = null
    }
  }
  useEffect(() => clear, [])

  return (
    <button
      type="button"
      className={`${className ?? ''} ${pressing ? 'pressing' : ''}`}
      onPointerDown={start}
      onPointerUp={clear}
      onPointerLeave={clear}
      onPointerCancel={clear}
      onContextMenu={(e) => e.preventDefault()}
    >
      {children}
    </button>
  )
}

/** 数字跳变动画（准备倒计时用） */
export function PopNumber({ value, className }: { value: string | number; className?: string }) {
  const [key, setKey] = useState(0)
  const last = useRef(value)
  useEffect(() => {
    if (last.current !== value) {
      last.current = value
      setKey((k) => k + 1)
    }
  }, [value])
  return (
    <div key={key} className={`pop ${className ?? ''}`}>
      {value}
    </div>
  )
}
