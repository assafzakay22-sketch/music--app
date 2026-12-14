# PulsePlay — Music & Video Player

A hybrid Web + Android music and video player built with **React**, **TypeScript**, **Vite**, and **Capacitor**.

## Features
- **Music & Video Playback**: Supports local device files (`mp3`, `wav`, `ogg`, `aac`, `m4a`, `flac`, `mp4`, `webm`, `mkv`, `mov`) and direct stream URLs.
- **Offline Demo Audio**: Built-in synthesized WAV tracks for instant testing.
- **Player Controls**: Play/pause, next/previous, seek bar, shuffle, repeat (`off` / `all` / `one`), volume/mute, playback speed (`0.5x`–`2x`), fullscreen & Picture-in-Picture for video, and Android lockscreen Media Session controls.
- **Playlists & Persistence**: Create playlists and save local files in IndexedDB.
- **Android Installable**:
  - **APK**: Automatically built via GitHub Actions (`.github/workflows/android-apk.yml`). Download the `pulseplay-android-debug-apk` artifact from the Actions tab and install `app-debug.apk` on your Android device.
  - **PWA**: Can also be installed directly from Chrome on Android via *Add to Home screen*.

## Development

```bash
npm install
npm run dev      # Start local dev server
npm test         # Run unit tests
npm run build    # Typecheck & build web bundle
npm run cap:sync # Build & sync assets to android/
```
