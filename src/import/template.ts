/** 标准导入模板 —— 6.1.1 / 6.1.2 */
export const TEMPLATE_HEADERS = [
  '星期',
  '标签',
  '动作名称',
  '方案',
  '休息(s)',
  '动作要领与注意事项',
  '替换方案1',
  '替换方案2',
]

const SAMPLE_ROWS: string[][] = [
  ['周一', '热身', '肩关节环绕', '正反各10圈×2组', '10', '站直，双手放肩上\n用肘部画大圆，幅度越大越好\n别耸肩', '居家：双手自然垂放画小圈 正反各10圈×2组', ''],
  ['周一', '训练', '平板哑铃卧推', '15次×4组', '90', '手肘打开约45°\n推起时呼气，下落时吸气', '居家：跪姿宽距俯卧撑 15次×3组', '出门：轻阻力带坐姿夹胸 15次×3组'],
  ['周一', '拉伸', '胸部拉伸', '保持35秒×2组（每侧）', '10', '手扶门框或墙\n身体向前拧', '无门框可仰卧手后伸 保持35秒×2组（每侧）', ''],
  ['周二', '热身', '猫牛式', '10次×2组', '10', '四足跪姿，吸气塌腰抬头\n呼气弓背低头', '', ''],
  ['周二', '训练', '引体向上', '5次×6组', '120', '启动前下沉肩胛，下巴过杆\n下落控制3秒', '居家：弹力绳助力引体 5次×6组', '出门：门上弹力绳高位下拉 12次×4组'],
  ['周三', '训练', '杠铃深蹲（组装杆）', '12次×4组', '90', '下放数3秒，起身1秒\n腰背直', '', ''],
  ['周四', '拉伸', '泡沫轴滚动大腿', '35秒×2组（每侧）', '10', '前后慢滚\n找到酸痛点停留5秒', '', ''],
  ['周五', '训练', '上斜哑铃卧推', '15次×4组', '90', '手肘约45°', '', ''],
  ['周六', '训练', '哑铃罗马尼亚硬拉', '12次×4组', '90', '髋部后移，背部中立', '', ''],
  ['周日', '拉伸', '全身放松拉伸', '保持35秒×2组', '10', '呼吸放慢', '', ''],
]

export async function buildTemplateWorkbook(): Promise<ArrayBuffer> {
  const XLSX = await import('xlsx')
  const aoa = [TEMPLATE_HEADERS, ...SAMPLE_ROWS]
  const ws = XLSX.utils.aoa_to_sheet(aoa)
  ws['!cols'] = [
    { wch: 8 },
    { wch: 8 },
    { wch: 20 },
    { wch: 22 },
    { wch: 10 },
    { wch: 40 },
    { wch: 34 },
    { wch: 34 },
  ]
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, '训练计划')

  // 第二个 sheet：把「方案怎么写」讲清楚，新手照着填就不会错
  const helpRows = [
    ['字段', '怎么填', '例子'],
    ['方案 · 次数型', '数字 + 次/个/圈，后面跟「×组数」', '15次×4组'],
    ['方案 · 计时型', '数字 + 秒/分钟，后面跟「×组数」', '保持35秒×2组'],
    ['方案 · 单侧', '末尾加「（每侧）」；每边 / 单侧 / 每腿 也认', '每侧20秒×3组'],
    ['方案 · 没写组数', '按 1 组处理，导入预览会标红待确认', '2分钟'],
    ['方案 · 休息中', '休息单独一列，不要写进方案里', '方案填 15次×4组，休息填 90'],
    ['休息(s)', '只填数字，单位秒；区间取下限（120-150 会变成 120）', '90'],
    ['标签', '热身 / 训练 / 拉伸 三选一，不填默认「训练」', '训练'],
    ['星期', '周一 ~ 周日；同一天可以写多行', '周三'],
    ['动作要领', '单元格内换行用 Alt+Enter', '下放数3秒，起身1秒'],
    ['替换方案1/2', '格式「标签：动作名 方案」', '居家：跪姿俯卧撑 15次×3组'],
    [],
    ['导入后在哪看解析结果', '导入预览页每个动作前会标「计时 / 次数」，对不上就在这里改', ''],
    ['单个动作改错了', '周计划 → 点某天 → 点动作展开，方案框下方会实时显示识别结果', ''],
  ]
  const helpSheet = XLSX.utils.aoa_to_sheet(helpRows)
  helpSheet['!cols'] = [{ wch: 22 }, { wch: 46 }, { wch: 32 }]
  XLSX.utils.book_append_sheet(wb, helpSheet, '填写说明')
  const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' })
  return out as ArrayBuffer
}

export function buildTemplateMarkdown(): string {
  const lines: string[] = []
  lines.push('# 训练计划模板')
  lines.push('')
  lines.push('> 一天一个 `# 周X：标题` 标题，下面按标签分表。表格列名不要改。')
  lines.push('> 单元格内换行用 `<br>`。休息只填单个数字（秒）。')
  lines.push('>')
  lines.push('> **方案怎么写**')
  lines.push('> - 次数型：`15次×4组`、`10圈×3组`')
  lines.push('> - 计时型：`保持35秒×2组`、`2分钟`')
  lines.push('> - 单侧动作：末尾加 `（每侧）`，`每侧20秒×3组` 也认')
  lines.push('> - 没写组数会按 1 组处理，导入预览会标红提醒')
  lines.push('')
  const byDay = new Map<string, string[][]>()
  SAMPLE_ROWS.forEach((r) => {
    const list = byDay.get(r[0]) ?? []
    list.push(r)
    byDay.set(r[0], list)
  })
  byDay.forEach((rows, day) => {
    lines.push(`# ${day}：训练日`)
    lines.push('')
    const tags = ['热身', '训练', '拉伸']
    tags.forEach((tag) => {
      const tagRows = rows.filter((r) => r[1] === tag)
      if (!tagRows.length) return
      lines.push(`### ${tag}`)
      lines.push('')
      lines.push('| 动作名称 | 方案 | 休息（s） | 动作要领与注意事项 | 临时替换方案 |')
      lines.push('|---|---|---|---|---|')
      tagRows.forEach((r) => {
        const cues = r[5].replace(/\n/g, '<br>')
        const subs = [r[6], r[7]].filter(Boolean).join('<br>')
        lines.push(`| ${r[2]} | ${r[3]} | ${r[4]} | ${cues} | ${subs} |`)
      })
      lines.push('')
    })
    lines.push('---')
    lines.push('')
  })
  return lines.join('\n')
}

/** 兼容旧调用：内部统一走 saveBlob（Android 会弹分享面板） */
export async function downloadBlob(
  data: BlobPart,
  filename: string,
  mime: string,
): Promise<{ ok: boolean; path?: string; error?: string }> {
  const { saveBlob } = await import('../platform/saveFile')
  return saveBlob(data, filename, mime)
}
