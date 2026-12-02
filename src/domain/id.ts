/** 轻量 id 生成器：避免 domain 层反向依赖 import 层造成循环引用 */
export function uid(prefix = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}
