# AR Compatibility Guide

No single AR engine runs identically across every device and browser. This application uses feature detection, clear fallbacks, and honest UI states instead of promising universal AR support.

## Supported Launch Modes

Configured on `<model-viewer>`:

```html
ar
ar-modes="webxr scene-viewer quick-look"
ar-scale="fixed"
```

| Platform | Browser | Primary Mode | Asset Format | Leaves Browser? | Notes |
| --- | --- | --- | --- | --- | --- |
| Android | Chrome (ARCore-capable) | WebXR (`immersive-ar`) | GLB (Meshopt) | No | Best in-browser experience when supported |
| Android | Chrome (without WebXR) | Google Scene Viewer | GLB | Yes (native app) | Requires Google Play Services for AR (ARCore) |
| iOS / iPadOS | Safari | Apple AR Quick Look | USDZ | Yes (native viewer) | Requires `#allowsContentScaling=0` for fixed 1:1 scale |
| Desktop | Chrome / Edge / Safari / Firefox | Interactive 3D Viewer | GLB (or placeholder) | N/A | Shows validated QR code to open item on phone |

## Important Platform Nuances

1. **Android Scene Viewer detection**: Browsers cannot reliably query whether ARCore / Google Play Services for AR is installed before firing the Scene Viewer intent. The UI honestly reports `"Likely"` rather than guaranteeing support.
2. **iOS Quick Look USDZ requirement**: Quick Look cannot consume GLB files. Until `raw-assets/pepsi.usdz` is placed and processed, iOS visitors see the interactive 3D viewer and an honest message that the USDZ asset is not configured yet.
3. **Fixed Physical Scale**:
   - On `<model-viewer>`, `ar-scale="fixed"` prevents pinch-resizing in WebXR and Scene Viewer.
   - On iOS Quick Look, `buildIosQuickLookUrl()` generates `/models/pepsi.usdz?v=<hash>#allowsContentScaling=0` (keeping the fragment after any query string).
4. **In-App Browsers (Embedded WebViews)**:
   - Instagram, Facebook/Messenger, TikTok, Snapchat, LinkedIn, X, LINE, WeChat, generic Android `; wv` WebViews, and iOS `WKWebView` frequently block camera access or native AR intents.
   - The app displays a non-blocking banner: `"Open in Chrome or Safari for the best AR experience."` with platform-specific steps while keeping normal 3D browsing functional.
5. **Pre-Permission UX & Privacy**:
   - Camera permission is never requested on page load.
   - Only tapping **Start AR** opens the 3-step bottom sheet (*Point at table*, *Move phone slowly*, *Tap to place*) showing `"Camera stays on your device. Nothing is recorded."`
6. **Auto-Rotation vs AR Interaction**:
   - `auto-rotate` runs only during normal 3D preview when `prefers-reduced-motion` is off and is paused when the viewer enters AR (`session-started` or `object-placed`).
7. **Placeholder Honesty**:
   - When an item's manifest status is `pending`, AR launch buttons remain disabled with an explicit explanation. No fake AR success messages are ever shown.
