/** 版本号唯一来源是 package.json，构建时注入 */
export const APP_VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : 'dev'

/** 带 v 前缀，用于 UI 展示 */
export const APP_VERSION_LABEL = 'v' + APP_VERSION
