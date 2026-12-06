/**
 * 把构建好的 debug APK 复制成带版本号的名字。
 * 用法：npm run apk
 * 产物：JustDoIt-debug_v1.1.1.apk（版本号取自 package.json）
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'))
const version = pkg.version

const src = path.join(ROOT, 'android', 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk')
if (!fs.existsSync(src)) {
  console.error(`✗ 找不到 APK：${src}\n  先跑：npm run build:android && cd android && gradlew.bat assembleDebug`)
  process.exit(1)
}

const dest = path.join(ROOT, `JustDoIt-debug_v${version}.apk`)
fs.copyFileSync(src, dest)

const mb = (fs.statSync(dest).size / 1024 / 1024).toFixed(1)
console.log(`✓ JustDoIt-debug_v${version}.apk  (${mb} MB)`)

/**
 * 同步 update.json：App 的「检查更新」会同时读 Releases 和这个文件。
 * 正常路径是 CI 把 APK 传到 Release 附件（App 优先用附件直链，走 GitHub CDN），
 * 这里只做兜底：指向 releases 页面，附件没传上去时用户也能手动挑包。
 */
const updatePath = path.join(ROOT, 'update.json')
const releaseUrl = 'https://github.com/CestBonLemonTea/JustDoIt/releases/latest'
const prev = fs.existsSync(updatePath) ? JSON.parse(fs.readFileSync(updatePath, 'utf8')) : null
fs.writeFileSync(
  updatePath,
  JSON.stringify(
    {
      version,
      url: releaseUrl,
      notes: prev && prev.version === version ? prev.notes : `v${version}，详见 CHANGELOG.md`,
    },
    null,
    2,
  ) + '\n',
)
console.log(`✓ update.json → v${version}`)

// 顺手清理旧版本，避免根目录堆一堆包（只删自己生成的那种命名）
const keep = path.basename(dest)
for (const f of fs.readdirSync(ROOT)) {
  if (/^JustDoIt-debug(_v[\d.]+)?\.apk$/.test(f) && f !== keep) {
    fs.unlinkSync(path.join(ROOT, f))
    console.log(`  已移除旧包 ${f}`)
  }
}
