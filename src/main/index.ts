import { app, BrowserWindow, ipcMain, globalShortcut } from 'electron';
import * as path from 'path';
import { TaskService } from '../application/services/TaskService';
import { TimerService } from '../application/services/TimerService';
import { TaskRepository, TimerRepository, DataStore } from '../infrastructure/storage/StorageRepository';
import { NotificationService } from '../infrastructure/notifications/NotificationService';
import { TrayManager } from '../infrastructure/tray/TrayManager';

let mainWindow: BrowserWindow | null = null;
let taskService: TaskService;
let timerService: TimerService;
let trayManager: TrayManager | null = null;
let isQuitting = false;
let isWidgetVisible = true;

function createWindow() {
  const { screen } = require('electron');
  const primaryDisplay = screen.getPrimaryDisplay();
  const { width, height } = primaryDisplay.workAreaSize;

  mainWindow = new BrowserWindow({
    width: width,
    height: height,
    x: 0,
    y: 0,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    hasShadow: false,
    icon: path.join(__dirname, '..', '..', 'assets', 'applogo.png'),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
  });

  // Start with window being interactive (not click-through)
  // The renderer will tell us when to enable/disable click-through

  // In development, load from Vite dev server
  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  } else {
    // Production: Load from built files
    const indexPath = path.join(__dirname, '..', 'renderer', 'index.html');
    mainWindow.loadFile(indexPath);
  }

  // Prevent window from closing, minimize to tray instead
  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault();
      mainWindow?.hide();
      return false;
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

async function initializeServices() {
  const appDataPath = app.getPath('userData');
  const dataStore = new DataStore(appDataPath);
  
  const taskRepository = new TaskRepository(dataStore);
  const timerRepository = new TimerRepository(dataStore);
  const notificationService = new NotificationService();

  taskService = new TaskService(taskRepository);
  timerService = new TimerService(timerRepository, notificationService);

  await timerService.initialize();
}

app.whenReady().then(async () => {
  await initializeServices();
  createWindow();
  setupIPC();

  // Initialize system tray
  trayManager = new TrayManager({
    onShow: () => {
      if (mainWindow) {
        if (mainWindow.isVisible()) {
          mainWindow.hide();
        } else {
          mainWindow.show();
          mainWindow.focus();
        }
      }
    },
    onQuit: () => {
      isQuitting = true;
      app.quit();
    },
    onStartTimer: () => {
      if (timerService) {
        const timer = timerService.getTimer();
        if (timer.isRunning) {
          timerService.pause();
        } else {
          timerService.start();
        }
      }
    },
    onResetTimer: () => {
      if (timerService) {
        timerService.reset();
      }
    },
    onToggleWidget: () => {
      isWidgetVisible = !isWidgetVisible;
      if (mainWindow) {
        mainWindow.webContents.send('toggle-widget-visibility', isWidgetVisible);
      }
      if (trayManager) {
        const timer = timerService.getTimer();
        trayManager.updateContextMenu(timer.isRunning, isWidgetVisible);
      }
    },
  });
  trayManager.initialize();

  // Register global keyboard shortcut: Shift + Alt + Left Arrow
  const registered = globalShortcut.register('Shift+Alt+Left', () => {
    console.log('Keyboard shortcut triggered: Shift+Alt+Left');
    if (mainWindow) {
      mainWindow.webContents.send('toggle-sidebar');
    }
  });

  if (registered) {
    console.log('Keyboard shortcut registered successfully: Shift+Alt+Left');
  } else {
    console.error('Failed to register keyboard shortcut: Shift+Alt+Left');
  }

  // Note: Escape key is handled locally in the renderer process (App.tsx)
  // to avoid interfering with system-wide shortcuts

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    } else if (mainWindow) {
      mainWindow.show();
    }
  });
});

app.on('window-all-closed', () => {
  // Don't quit on window close - app stays in tray
  // Only quit when explicitly requested from tray menu
});

app.on('before-quit', () => {
  isQuitting = true;
  if (timerService) {
    timerService.cleanup();
  }
  if (trayManager) {
    trayManager.destroy();
  }
  globalShortcut.unregisterAll();
});

function setupIPC() {
  // Window control IPC
  ipcMain.on('set-ignore-mouse-events', (event, ignore, options) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    if (win) {
      win.setIgnoreMouseEvents(ignore, options);
    }
  });

  // Handle cursor position updates to determine click-through
  let widgetBounds: { x: number; y: number; width: number; height: number } | null = null;
  let sidebarOpen = false;

  ipcMain.on('update-widget-bounds', (_, bounds) => {
    widgetBounds = bounds;
  });

  ipcMain.on('sidebar-state', (event, isOpen) => {
    sidebarOpen = isOpen;
    const win = BrowserWindow.fromWebContents(event.sender);
    if (win) {
      if (isOpen) {
        // Sidebar open - make window interactive
        win.setIgnoreMouseEvents(false);
      } else {
        // Sidebar closed - check cursor position
        checkCursorPosition(win);
      }
    }
  });

  function checkCursorPosition(win: BrowserWindow) {
    const { screen } = require('electron');
    const cursorPos = screen.getCursorScreenPoint();
    const winBounds = win.getBounds();
    
    // Convert cursor position to window-relative coordinates
    const relativeX = cursorPos.x - winBounds.x;
    const relativeY = cursorPos.y - winBounds.y;

    if (widgetBounds && 
        relativeX >= widgetBounds.x && 
        relativeX <= widgetBounds.x + widgetBounds.width &&
        relativeY >= widgetBounds.y && 
        relativeY <= widgetBounds.y + widgetBounds.height) {
      // Cursor over widget - make interactive
      win.setIgnoreMouseEvents(false);
    } else {
      // Cursor not over widget - make click-through
      win.setIgnoreMouseEvents(true, { forward: true });
    }
  }

  // Check cursor position periodically
  setInterval(() => {
    if (mainWindow && !sidebarOpen && widgetBounds) {
      checkCursorPosition(mainWindow);
    }
  }, 100); // Check every 100ms

  // Task Service IPC
  ipcMain.handle('task:getAll', async () => {
    return await taskService.getAllTasks();
  });

  ipcMain.handle('task:add', async (_, text: string) => {
    return await taskService.addTask(text);
  });

  ipcMain.handle('task:toggle', async (_, id: string) => {
    await taskService.toggleTask(id);
  });

  ipcMain.handle('task:update', async (_, id: string, text: string) => {
    await taskService.updateTaskText(id, text);
  });

  ipcMain.handle('task:delete', async (_, id: string) => {
    await taskService.deleteTask(id);
  });

  // Timer Service IPC
  ipcMain.handle('timer:get', () => {
    return timerService.getTimer();
  });

  ipcMain.handle('timer:start', () => {
    timerService.start();
  });

  ipcMain.handle('timer:pause', () => {
    timerService.pause();
  });

  ipcMain.handle('timer:reset', () => {
    timerService.reset();
  });

  ipcMain.handle('timer:setDuration', (_, minutes: number) => {
    timerService.setDuration(minutes);
  });

  // Timer tick callback
  timerService.onTick((timer) => {
    mainWindow?.webContents.send('timer:tick', timer);
    // Update tray menu to reflect timer state
    if (trayManager) {
      trayManager.updateContextMenu(timer.isRunning, isWidgetVisible);
    }
  });

  timerService.onComplete(() => {
    mainWindow?.webContents.send('timer:complete');
    // Update tray menu when timer completes
    if (trayManager) {
      trayManager.updateContextMenu(false, isWidgetVisible);
    }
  });
}
