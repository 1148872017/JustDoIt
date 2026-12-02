/**
 * Excel 解析 —— 6.3
 * - SheetJS 读取，表头行自动探测（前 10 行内找含"动作/名称/方案"的行）
 * - 合并单元格向下填充
 * - 多 sheet：sheet 名含周一~周日 → 按 sheet 分日；否则按「星期」列分日
 */
import { parseWeekday } from '../domain/scheme'
import type { ParsedDay, ParsedDoc, RawRow } from './raw'
import { detectColumns, isSkippableTable, rowsFromTable, normalizeText } from './raw'
import type { FieldKey } from './raw'

export interface SheetTable {
  sheetName: string
  headerRow: number
  headers: string[]
  rows: string[][]
  /** sheet 名里带的星期 */
  weekdayFromName: number | null
  mapping: Partial<Record<FieldKey, number>>
}

/** 动态加载 xlsx：首屏不背 430KB 的解析库（2.1.4 首屏白屏对策） */
export async function readWorkbook(buf: ArrayBuffer): Promise<{ tables: SheetTable[]; workbookName: string }> {
  const XLSX = await import('xlsx')
  const wb = XLSX.read(buf, { type: 'array' })
  const tables: SheetTable[] = wb.SheetNames.map((name) => {
    const sheet = wb.Sheets[name]
    const matrix = XLSX.utils.sheet_to_json<string[]>(sheet, {
      header: 1,
      raw: false,
      defval: '',
      blankrows: false,
    }) as unknown as string[][]

    let headerRow = 0
    for (let i = 0; i < Math.min(10, matrix.length); i++) {
      const joined = matrix[i].join('|')
      if (/动作|名称|方案/.test(joined)) {
        headerRow = i
        break
      }
    }
    const headers = (matrix[headerRow] ?? []).map((c) => normalizeText(String(c ?? '')))
    const rows = matrix.slice(headerRow + 1).map((r) => r.map((c) => String(c ?? '')))
    return {
      sheetName: name,
      headerRow,
      headers,
      rows,
      weekdayFromName: parseWeekday(name),
      mapping: detectColumns(headers),
    }
  })
  return { tables, workbookName: wb.SheetNames[0] ?? '导入方案' }
}

const TAG_ONLY = /^(热身|训练|拉伸|恢复|放松)$/

export function tableToDoc(tables: SheetTable[], planName: string): ParsedDoc {
  const warnings: string[] = []
  const byWeekday = new Map<number, ParsedDay>()

  const ensureDay = (weekday: number, title?: string): ParsedDay => {
    let d = byWeekday.get(weekday)
    if (!d) {
      d = { weekday, title: title || '', rows: [] }
      byWeekday.set(weekday, d)
    }
    return d
  }

  tables.forEach((table) => {
    if (isSkippableTable(table.headers)) {
      warnings.push(`跳过非训练表：${table.sheetName}`)
      return
    }
    const mapping = table.mapping
    if (mapping.name === undefined) {
      warnings.push(`「${table.sheetName}」未识别到动作名称列，已按第 1 列兜底`)
    }
    const effective: Partial<Record<FieldKey, number>> =
      mapping.name === undefined ? { name: 0, scheme: 1, rest: 2, cues: 3, sub1: 4 } : mapping

    let currentWeekday: number | null = table.weekdayFromName
    let currentTag = ''
    let lastWeekdayCell = ''
    let lastTagCell = ''

    table.rows.forEach((row) => {
      const cells = row.map((c) => normalizeText(c))
      if (cells.every((c) => !c)) return

      // 星期列向下填充（合并单元格）
      if (effective.weekday !== undefined) {
        const cell = cells[effective.weekday]
        if (cell) {
          const wd = parseWeekday(cell)
          if (wd) {
            currentWeekday = wd
            lastWeekdayCell = cell
          }
        }
      }

      // 独立标签行：首列是 热身/训练/拉伸，其余列空
      const nonEmpty = cells.filter(Boolean)
      if (nonEmpty.length === 1 && TAG_ONLY.test(nonEmpty[0].trim())) {
        currentTag = nonEmpty[0].trim()
        return
      }

      if (effective.tag !== undefined) {
        const t = cells[effective.tag]
        if (t) {
          currentTag = t
          lastTagCell = t
        }
      }

      const rows = rowsFromTable(table.headers, [cells], effective, currentTag)
      const wd = currentWeekday ?? 1
      const day = ensureDay(wd, table.weekdayFromName ? table.sheetName : '')
      day.rows.push(...rows)
    })

    if (currentWeekday === null && table.rows.length > 0) {
      warnings.push(`「${table.sheetName}」没有星期信息，已归入周一`)
    }
  })

  const days = Array.from(byWeekday.values()).sort((a, b) => a.weekday - b.weekday)
  return { name: planName, days, warnings }
}

export function readExcelFile(file: File): Promise<ParsedDoc & { tables: SheetTable[] }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('文件读取失败'))
    reader.onload = async () => {
      try {
        const buf = reader.result as ArrayBuffer
        const { tables, workbookName } = await readWorkbook(buf)
        const name = file.name.replace(/\.(xlsx|xls|csv)$/i, '') || workbookName
        const doc = tableToDoc(tables, name)
        resolve({ ...doc, tables })
      } catch (e) {
        reject(new Error('无法解析，请检查文件格式'))
      }
    }
    reader.readAsArrayBuffer(file)
  })
}
