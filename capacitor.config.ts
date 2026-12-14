import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.musicapp.player',
  appName: 'PulsePlay',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
