/** 会话构建：训练开始时锁定 weekKey + 计划快照（决策四 / 3. 数据模型） */
import type { DayPlan, Plan, Session, SessionSnapshot, Settings } from './types'
import { uid } from '../import/raw'

export function buildSnapshot(plan: Plan, day: DayPlan, settings: Settings): SessionSnapshot {
  return {
    planId: plan.id,
    planName: plan.name,
    dayTitle: day.title,
    weekday: day.weekday,
    exercises: day.exercises.map((e) => ({
      exerciseId: e.id,
      name: e.name,
      tag: e.tag,
      metric: e.metric,
      value: e.value,
      unitLabel: e.unitLabel,
      sets: e.sets,
      restSec: e.restSec,
      leadInSec: settings.leadInSec,
      perSide: e.perSide,
      rawScheme: e.rawScheme,
      cues: e.cues,
      substitutes: e.substitutes,
    })),
  }
}

export function createSession(
  plan: Plan,
  day: DayPlan,
  settings: Settings,
  weekKey: string,
  now = Date.now(),
): Session {
  const id = uid('sess')
  const snapshot = buildSnapshot(plan, day, settings)
  const records = snapshot.exercises.flatMap((e) =>
    Array.from({ length: Math.max(1, e.sets) }, (_, i) => ({
      id: `${id}-${e.exerciseId}-${i}`,
      sessionId: id,
      exerciseId: e.exerciseId,
      setIndex: i,
      status: 'pending' as const,
      startedAt: null,
      completedAt: null,
      plannedDurationSec: e.metric === 'duration' ? e.value : null,
      extraSec: 0,
      usedSubstitute: null,
    })),
  )
  return {
    id,
    planId: plan.id,
    dayPlanId: day.id,
    weekKey,
    startedAt: now,
    endedAt: null,
    status: 'active',
    transitionRestSec: settings.transitionRestSec,
    snapshot,
    records,
    runtime: null,
  }
}

export function sessionDurationMin(session: Session): number {
  const end = session.endedAt ?? Date.now()
  return Math.max(1, Math.round((end - session.startedAt) / 60000))
}
