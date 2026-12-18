# Native quick-scan and system-capture integration

## What the current app does

The delivered app is an installable, responsive PWA for modern iPhone, iPad, and Android browsers. Its sticky **Quick scan** control opens the in-app camera workflow. Users can also choose an existing screenshot or photo. OCR and HEIC conversion run on the device, and the offline reasoning core works after the relevant assets have been cached.

This is deliberately not presented as a system-wide screenshot service. The operating systems do not grant an ordinary web app that capability.

## iPhone and iPad: the platform reality

A normal iOS/iPadOS app cannot:

- silently take a screenshot of another app;
- read another app’s screen in the background;
- place an arbitrary floating button over other apps; or
- add a custom button to the system Accessibility button section that bypasses user action and app sandboxing.

Control Center controls, widgets, App Intents, and Shortcuts can provide quick access to an app action, but they do not remove these privacy boundaries. ReplayKit broadcast extensions require a user-initiated broadcast and show system recording status; they are not a silent accessibility scanner.

### Recommended iOS production workflow

1. **Wrap the PWA with Capacitor** or use a native WKWebView shell.
2. Add an **App Intent / Shortcuts action** such as “Scan with Kinetiq” that accepts an image. A user can build a shortcut: **Take Screenshot → Scan with Kinetiq**. The user explicitly taps the shortcut.
3. Optionally add a **Share Extension** so the flow is **Screenshot → Share → Kinetiq**. Use `NSItemProvider` to receive the image and an App Group container to hand it safely to the host app.
4. Open the host app to the existing review/transcription screen. Do not auto-solve before the learner can inspect the image and OCR text.
5. Only consider a **Broadcast Upload Extension** if a user-initiated screen-broadcast workflow is essential and Apple accepts the use case. It must clearly show recording status and handle sample buffers within extension memory limits.

### Capacitor starting point

```bash
npm install @capacitor/core @capacitor/ios
npm install -D @capacitor/cli
npx cap init Kinetiq ai.arena.kinetiq --web-dir dist
npx cap add ios
npm run build
npx cap sync ios
npx cap open ios
```

Add the native App Intent/Share Extension targets in Xcode, configure the App Group and image usage descriptions, then test on a physical iPad and iPhone. A browser file input alone does not implement these native extension targets.

## Android: the platform reality

Android offers more native hooks, but they still require explicit user action, permissions, and policy compliance:

- **MediaProjection** screen capture requires user consent and, on current Android versions, an appropriate foreground service with the media-projection type. It is not a silent background screenshot API.
- **AccessibilityService.takeScreenshot** is availability- and API-level-dependent and requires the user to enable the accessibility service. Accessibility APIs are heavily scrutinized on Google Play and must not be used to bypass privacy or for unrelated data collection.
- A floating overlay button requires overlay permission and a persistent, understandable user-facing service/notification where applicable.

### Recommended Android production workflow

1. Wrap the PWA with Capacitor and register an `ACTION_SEND` image share target: **Screenshot → Share → Kinetiq**.
2. Add a **Quick Settings tile** or app shortcut that opens Kinetiq’s camera/scan screen. This provides one-tap access without claiming to capture silently.
3. If system-wide capture is genuinely essential, implement a native, explicit-consent MediaProjection flow with a foreground service, stop control, redaction, and a clear privacy policy. Obtain legal/store-policy review before release.
4. Use an AccessibilityService screenshot only if it is the core, eligible accessibility use case—not merely a shortcut around MediaProjection consent or store rules.

### Capacitor starting point

```bash
npm install @capacitor/core @capacitor/android
npm install -D @capacitor/cli
npx cap init Kinetiq ai.arena.kinetiq --web-dir dist
npx cap add android
npm run build
npx cap sync android
npx cap open android
```

Add the share-target intent filter and native tile/service code in Android Studio. Request only the permissions needed for the chosen flow and test on current physical Android versions.

## Privacy and release requirements for either platform

- Show a clear confirmation before any screen capture or upload.
- Keep OCR on device where possible; disclose exactly when an image goes to an AI provider.
- Do not save full-screen images or history in the background by default.
- Provide visible stop/revoke controls and exclude sensitive apps or content where the OS supports it.
- Never collect screenshots for advertising, profiling, or unrelated analytics.
- Prepare App Store and Google Play declarations, screenshots, permission explanations, and a privacy policy for the actual native behavior.
- Test camera permission denial, low memory, rotation, Dark Mode, notches, tablet multitasking, offline use, and OS-version differences on physical devices.

## Best MVP choice

For the next production milestone, use **native share extensions + an iOS App Intent/Shortcuts action + an Android Quick Settings tile**, all opening the existing Kinetiq review screen. This gives a fast, trustworthy workflow without promising impossible silent capture or risking rejection for unnecessary accessibility/screen-recording permissions.
