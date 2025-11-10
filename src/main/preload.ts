import { contextBridge, ipcRenderer } from 'electron';
import { Task } from '../domain/entities/Task';
import { Timer } from '../domain/entities/Timer';

// Expose window control functions
contextBridge.exposeInMainWorld('electronAPI', {
  setIgnoreMouseEvents: (ignore: boolean, options?: { forward: boolean }) => {
    ipcRenderer.send('set-ignore-mouse-events', ignore, options);
  },
  updateWidgetBounds: (bounds: { x: number; y: number; width: number; height: number }) => {
    ipcRenderer.send('update-widget-bounds', bounds);
  },
  setSidebarState: (isOpen: boolean) => {
    ipcRenderer.send('sidebar-state', isOpen);
  },
  onToggleSidebar: (callback: () => void) => {
    // Remove any existing listeners first to avoid duplicates
    ipcRenderer.removeAllListeners('toggle-sidebar');
    ipcRenderer.on('toggle-sidebar', () => callback());
  },
  onCloseSidebar: (callback: () => void) => {
    // Remove any existing listeners first to avoid duplicates
    ipcRenderer.removeAllListeners('close-sidebar');
    ipcRenderer.on('close-sidebar', () => callback());
  },
  onToggleWidgetVisibility: (callback: (isVisible: boolean) => void) => {
    // Remove any existing listeners first to avoid duplicates
    ipcRenderer.removeAllListeners('toggle-widget-visibility');
    ipcRenderer.on('toggle-widget-visibility', (_, isVisible) => callback(isVisible));
  },
});

contextBridge.exposeInMainWorld('taskService', {
  getAllTasks: (): Promise<Task[]> => ipcRenderer.invoke('task:getAll'),
  addTask: (text: string): Promise<Task> => ipcRenderer.invoke('task:add', text),
  toggleTask: (id: string): Promise<void> => ipcRenderer.invoke('task:toggle', id),
  updateTaskText: (id: string, text: string): Promise<void> => 
    ipcRenderer.invoke('task:update', id, text),
  deleteTask: (id: string): Promise<void> => ipcRenderer.invoke('task:delete', id),
});

contextBridge.exposeInMainWorld('timerService', {
  getTimer: (): Timer => ipcRenderer.sendSync('timer:get'),
  start: (): Promise<void> => ipcRenderer.invoke('timer:start'),
  pause: (): Promise<void> => ipcRenderer.invoke('timer:pause'),
  reset: (): Promise<void> => ipcRenderer.invoke('timer:reset'),
  setDuration: (minutes: number): Promise<void> => ipcRenderer.invoke('timer:setDuration', minutes),
  onTick: (callback: (timer: Timer) => void): void => {
    ipcRenderer.on('timer:tick', (_, timer) => callback(timer));
  },
  onComplete: (callback: () => void): void => {
    ipcRenderer.on('timer:complete', () => callback());
  },
});
