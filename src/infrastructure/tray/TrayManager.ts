import { Tray, Menu, nativeImage } from 'electron';
import * as path from 'path';

export interface TrayManagerConfig {
  onShow: () => void;
  onQuit: () => void;
  onStartTimer?: () => void;
  onResetTimer?: () => void;
  onToggleWidget?: () => void;
}

export class TrayManager {
  private tray: Tray | null = null;
  private config: TrayManagerConfig;

  constructor(config: TrayManagerConfig) {
    this.config = config;
  }

  initialize(): void {
    // Determine icon path based on platform
    const iconPath = this.getIconPath();
    
    // Create tray icon
    const icon = nativeImage.createFromPath(iconPath);
    this.tray = new Tray(icon);

    // Set tooltip
    this.tray.setToolTip('Don\'t Shift');

    // Build context menu
    this.updateContextMenu();

    // Handle click events
    this.tray.on('click', () => {
      // Toggle window on single click (Windows/Linux)
      this.config.onShow();
    });

    this.tray.on('double-click', () => {
      // Toggle window on double click
      this.config.onShow();
    });

    console.log('System tray initialized');
  }

  private getIconPath(): string {
    const assetsPath = path.join(__dirname, '..', '..', '..', 'assets');
    
    if (process.platform === 'win32') {
      // Windows: Use applogo.png (will be converted to .ico by electron-builder)
      return path.join(assetsPath, 'applogo.png');
    } else if (process.platform === 'darwin') {
      // macOS: Use applogo.png (Template version if available for dark mode support)
      const templatePath = path.join(assetsPath, 'applogoTemplate.png');
      const fs = require('fs');
      if (fs.existsSync(templatePath)) {
        return templatePath;
      }
      return path.join(assetsPath, 'applogo.png');
    } else {
      // Linux: Use applogo.png
      return path.join(assetsPath, 'applogo.png');
    }
  }

  updateContextMenu(timerRunning: boolean = false, widgetVisible: boolean = true): void {
    if (!this.tray) return;

    const menuTemplate: Electron.MenuItemConstructorOptions[] = [
      {
        label: 'Show Don\'t Shift',
        click: () => this.config.onShow(),
      },
      { type: 'separator' },
    ];

    // Add widget visibility toggle if callback is provided
    if (this.config.onToggleWidget) {
      menuTemplate.push(
        {
          label: widgetVisible ? 'Hide Widget Button' : 'Show Widget Button',
          click: () => this.config.onToggleWidget?.(),
        },
        { type: 'separator' }
      );
    }

    // Add timer controls if callbacks are provided
    if (this.config.onStartTimer && this.config.onResetTimer) {
      menuTemplate.push(
        {
          label: timerRunning ? 'Pause Timer' : 'Start Timer',
          click: () => this.config.onStartTimer?.(),
        },
        {
          label: 'Reset Timer',
          click: () => this.config.onResetTimer?.(),
        },
        { type: 'separator' }
      );
    }

    menuTemplate.push({
      label: 'Quit Don\'t Shift',
      click: () => this.config.onQuit(),
    });

    const contextMenu = Menu.buildFromTemplate(menuTemplate);
    this.tray.setContextMenu(contextMenu);
  }

  setTooltip(tooltip: string): void {
    if (this.tray) {
      this.tray.setToolTip(tooltip);
    }
  }

  destroy(): void {
    if (this.tray) {
      this.tray.destroy();
      this.tray = null;
    }
  }

  displayBalloon(title: string, content: string): void {
    if (this.tray && process.platform === 'win32') {
      // Windows-specific balloon notification
      this.tray.displayBalloon({
        title,
        content,
        icon: nativeImage.createFromPath(this.getIconPath()),
      });
    }
  }
}
