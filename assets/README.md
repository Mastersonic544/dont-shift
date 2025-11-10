# Assets Folder

This folder contains icon and image assets for the Don't Shift application.

## Current Icons

- **applogo.png** - Main application icon/logo (used across all platforms)
  - Windows: App icon, taskbar, system tray
  - macOS: App icon, dock, menu bar
  - Linux: App icon, system tray
- **icon.ico** (32x32) - Legacy Windows icon (replaced by applogo.png)
- **icon.png** (32x32) - Legacy icon (replaced by applogo.png)
- **shiftSymbol.png** (1558x1439) - Large shift symbol for widget button overlay

## Icon Usage

### Application Icon
`applogo.png` is the primary icon used throughout the application:
- **electron-builder**: Configured in `package.json` for all platforms
- **BrowserWindow**: Set as window icon in `src/main/index.ts`
- **System Tray**: Used in `src/infrastructure/tray/TrayManager.ts`

### Widget Button
`shiftSymbol.png` is specifically for the floating widget button overlay (not the app icon)

## Optional: macOS Template Icon

For better macOS menu bar integration with automatic dark mode support, you can create:

**applogoTemplate.png**
- Black/monochrome version of applogo.png on transparent background
- macOS will automatically invert colors for dark mode
- Naming convention: Must end with "Template"
- If this file exists, TrayManager will use it on macOS

### Creating a Template Icon

1. Open `applogo.png` in an image editor
2. Convert to pure black (#000000) on transparent background
3. Save as `applogoTemplate.png`
4. macOS will handle light/dark theme switching automatically

## Icon Requirements

- **Format**: PNG with transparency (electron-builder will convert as needed)
- **Recommended sizes**: 
  - App icon: 512x512 or 1024x1024
  - Tray icon: Works at 16x16, 24x24, 32x32
- **Quality**: High resolution for best results across all platforms

## Build Process

electron-builder automatically:
- Converts PNG to .ico for Windows
- Converts PNG to .icns for macOS
- Uses PNG directly for Linux
- Generates all required sizes from the source image
