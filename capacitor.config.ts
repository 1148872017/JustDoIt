import type { CapacitorConfig } from '@capacitor/cli'

/**
 * M4：加壳时才需要。
 * npm i @capacitor/core @capacitor/cli @capacitor/android
 * npx cap add android && npm run build && npx cap sync
 */
const config: CapacitorConfig = {
  appId: 'app.justdoit.training',
  appName: 'JustDoIt',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
    backgroundColor: '#0b0b0d',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 300,
      backgroundColor: '#0b0b0d',
      showSpinner: false,
    },
  },
}

export default config
