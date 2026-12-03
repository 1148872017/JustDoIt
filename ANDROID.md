# Android 打包说明（M4）

Android 工程已生成在 `android/`，Web 产物已同步，插件（`@capacitor/app`）已注册。
**APK 已在本机构建成功，并在 API 37 模拟器上实测通过。**

## 你这台机器的实际状态

| 项 | 状态 |
|---|---|
| Android Studio | ✅ `D:\Program Files\Android\Android Studio` |
| 内置 JDK（JBR） | ⚠️ 25.0.4 —— 太新，Gradle 8.2.1 跑不了 |
| **JDK 17** | ✅ 已装到 `C:\Users\YJC\.jdks\temurin-17`（Temurin 17.0.21.1） |
| Android SDK | ✅ `C:\Users\YJC\AppData\Local\Android\Sdk` |
| 已装平台 | `android-34` + `android-37.0`，build-tools `36.0.0` |
| 模拟器 | ✅ `Medium_Phone_API_37.0` |
| 构建缓存 | ✅ `~/.gradle` 已预热（约 900MB），二次构建约 40 秒 |

**关键**：Gradle 8.2.1 最高支持 Java 20，用 JBR 25 会报
`Unsupported class file major version 69`。所以 Gradle 必须指到 JDK 17。

## 五步出包

### 1. 打开工程

Android Studio → Open → 选 `D:\AI_Workspace\Project\JustDoIt\android` → Trust Project。

### 2. 把 Gradle JDK 指到 17

`File → Settings → Build, Execution, Deployment → Build Tools → Gradle`

右侧 **Gradle JDK** → **Add JDK…** → 选目录 `C:\Users\YJC\.jdks\temurin-17` → OK。

> 如果下拉里已经出现 `temurin-17`，直接选它。
> 不要用 `jbr-25`，也不要用系统的 JDK 1.8。

### 3. 等 Gradle Sync

依赖与 Gradle 发行版都已缓存，正常 1–3 分钟完成。
工程已配好国内镜像（腾讯 Gradle 源 + 阿里云 Maven），以后清缓存重下也快。

### 4. 选设备并运行

右上角设备下拉选 `Medium_Phone_API_37.0`，点 ▶ Run。
模拟器首次冷启动约 1–2 分钟。

### 5. 出正式包

`Build → Generate Signed Bundle / APK → APK`
首次需要创建 keystore（自己填密码，有效期建议 25 年以上），之后一直复用同一个。

产物：`android/app/build/outputs/apk/release/app-release.apk`

## 命令行出包（已实测可用）

```bash
npm run build:android
cd android
set JAVA_HOME=C:\Users\YJC\.jdks\temurin-17
set ANDROID_HOME=C:\Users\YJC\AppData\Local\Android\Sdk
gradlew.bat assembleDebug
```

产物 `android/app/build/outputs/apk/debug/app-debug.apk`，约 3.9MB。
装机：`adb install -r app-debug.apk`，或把 APK 传到手机点安装。

## 每次改了 Web 代码

```bash
npm run build:android
```

只跑 `cap sync` 不会重新编译前端，必须先 build 再 sync。改完回 Studio 直接 Run。

## 实测记录（API 37 模拟器）

| 验证项 | 结果 |
|---|---|
| 安装启动、首屏渲染 | ✅ 四个 tab、空态正常 |
| 导入示例计划（74 个动作） | ✅ 预览、确认、落地到周计划 |
| 弹窗居中与遮罩 | ✅ 导入确认框居中，背景模糊正常 |
| 周计划进度条 / 重置提示 | ✅ |
| 物理返回键：编辑页 → 周计划 | ✅ |
| 物理返回键：训练中 → 退出确认框 | ✅（修过一个优先级 bug） |
| 物理返回键：有弹窗时 → 先关弹窗 | ✅ |
| 物理返回键：根页面 → 最小化 | ✅ 回到桌面，进程保留 |

## 常见报错

| 报错 | 原因 | 处理 |
|---|---|---|
| `Unsupported class file major version 69` | Gradle 用了 JDK 25 | 第 2 步换成 JDK 17 |
| `SDK location not found` | 缺 local.properties | 已生成；删了重开 Studio 会自动补 |
| `Failed to install SDK components: platforms;android-34` | 缺 API 34 | SDK Manager 手动勾 Android 14 (API 34) |
| 白屏 | 资源路径问题 | 已设 `base: './'`，确认先 build 再 sync |
| Gradle 下载卡住 | 官方源慢 | wrapper 已指向腾讯镜像，失效可改回官方地址 |

## 常用自定义位置

| 要改什么 | 文件 |
|---|---|
| 应用名 | `android/app/src/main/res/values/strings.xml` → `app_name` |
| 包名 | `android/app/build.gradle` → `applicationId` + `capacitor.config.ts` → `appId` |
| 图标 | `android/app/src/main/res/mipmap-*/ic_launcher*.png` |
| 启动背景色 | `android/app/src/main/res/values/styles.xml` |
| 权限 | `android/app/src/main/AndroidManifest.xml`（已加 VIBRATE / WAKE_LOCK） |

## 已知注意事项

- **震动**：已声明 `VIBRATE` 权限；`src/platform/native.ts` 优先用 Capacitor Haptics 插件，
  没装时回退 `navigator.vibrate`。
- **屏幕常亮**：`navigator.wakeLock` 在 `https://localhost` 安全上下文里可用。
- **返回键**：`platform/backButton.ts` 是两级结构——页面内浮层（训练页/弹窗）优先，
  路由退栈兜底，都没有则最小化。
- **minSdk**：22（Android 5.1 起），targetSdk 34。
