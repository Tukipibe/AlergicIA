import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.alergicia.app',
  appName: 'AlergicIA',
  webDir: 'www',
  android: {

    allowMixedContent: process.env.CAP_ALLOW_HTTP === '1',
  },
};

export default config;
