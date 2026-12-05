import type { Phase, TrainState } from './machine'

/**
 * 由「阶段变化」推导要播报的那句话。
 *
 * 纯函数，不碰 DOM 也不碰音频，方便单测。
 * 返回 null 表示这一刻不需要说话（避免和上一条重复、避免刷屏）。
 *
 * 注意：进入 REST / TRANSITION_REST 时，machine 已经把 exIndex / setIndex
 * 推进到「下一组」，所以这里直接用 state 里的索引就是即将要做的那个动作。
 */
export function announcementFor(prev: Phase, state: TrainState): string | null {
  if (prev === state.phase) return null

  const ex = state.exercises[state.exIndex]
  if (!ex) return null

  const setNo = state.setIndex + 1
  const amount = ex.metric === 'duration' ? `${ex.value}秒` : `${ex.value}${ex.unitLabel}`
  const side = ex.perSide ? '，每侧' : ''
  const lead = `${ex.name}，第 ${setNo} 组，${amount}${side}`

  switch (state.phase) {
    case 'SET_LEADIN':
      // 刚休息完进来时，REST_ALARM 已经报过「准备 XXX」，不重复
      return prev === 'REST_ALARM' ? null : lead
    case 'SET_ACTIVE':
      // 准备倒计时设为 0 会跳过 SET_LEADIN，这里补一句
      return prev === 'SET_LEADIN' ? null : lead
    case 'SET_TIMING':
      // 计时动作：前面已经报过内容，这里只报「开始」
      return prev === 'SET_LEADIN' || prev === 'SET_ACTIVE' ? '开始' : null
    case 'SET_TIMEUP':
      return '时间到'
    case 'REST':
      return `休息 ${Math.round((state.restTotalMs || 0) / 1000)} 秒`
    case 'TRANSITION_REST':
      return `休息 ${Math.round((state.restTotalMs || 0) / 1000)} 秒，下一个：${ex.name}`
    case 'REST_ALARM':
      return `休息结束，准备${ex.name}，第 ${setNo} 组`
    case 'SESSION_DONE':
      return '训练完成，辛苦了'
    default:
      return null
  }
}
