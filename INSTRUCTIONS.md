# Don't Shift - Project Instructions

## Project Overview

**Don't Shift** is a minimalist productivity companion that provides a sidebar overlay and desktop widget for distraction-free focus. It combines a Pomodoro timer with a flexible task/notes list without enforcing any specific workflow.

### Core Philosophy
- **Non-intrusive**: Tools available when needed, invisible when not
- **User autonomy**: No forced workflows, notifications, or opinions
- **Simplicity**: Only essential features, zero bloat
- **Persistence**: User maintains full control over their data

## Features

### 1. Sidebar (Collapsible Overlay)
- **Collapsed state**: Circle button with shift key arrow (⇧) icon
- **Expanded state**: Shows full interface
- **Position**: Overlay that sits on top of other applications
- **Behavior**: Can be toggled open/closed by user

### 2. Pomodoro Timer
- Simple numeric display (MM:SS format)
- Start/Pause and Reset buttons
- Runs independently in background even when sidebar is collapsed
- Single notification when timer completes (no other interruptions)
- Not tied to any specific task

### 3. Task/Notes List
- Text input field to add new items
- Each item has:
  - Checkbox (can be checked/unchecked)
  - Text content (editable)
  - Trash icon (explicit delete action)
- Checked items remain visible until user deletes them
- List persists between sessions
- No automatic archiving or hiding of completed items

### 4. Desktop Widget
- Compact view of current state
- Shows timer and task list
- Always visible on desktop
- Quick access point (clicking opens full sidebar)

## Technical Requirements

### Architecture Principles (Clean Architecture)

```
src/
├── domain/              # Business logic (pure, no dependencies)
│   ├── entities/        # Core models (Task, Timer)
│   ├── repositories/    # Repository interfaces
│   └── usecases/        # Business rules
│
├── application/         # Application services
│   ├── services/        # Orchestration layer
│   └── state/          # State management
│
├── infrastructure/      # External concerns
│   ├── storage/        # File system, persistence
│   ├── notifications/  # OS notifications
│   ├── tray/           # System tray management
│   └── window/         # Window management, overlay
│
├── presentation/        # UI layer
│   ├── components/     # React/UI components
│   ├── sidebar/        # Sidebar UI
│   ├── widget/         # Widget UI
│   └── hooks/          # Custom hooks
│
└── main/               # Entry point, dependency injection
```

### Key Architecture Decisions

1. **Domain Layer (Core)**
   - Task entity: { id, text, isChecked, createdAt }
   - Timer entity: { duration, remaining, isRunning, isPaused }
   - Repository interfaces define contracts, not implementations

2. **Application Layer**
   - TaskService: add, update, delete, toggle tasks
   - TimerService: start, pause, reset, tick operations
   - State management should be framework-agnostic

3. **Infrastructure Layer**
   - StorageRepository: implements persistence (JSON file recommended)
   - NotificationService: OS-level notifications for timer completion
   - TrayManager: handles system tray icon, context menu, and window visibility
   - WindowManager: handles sidebar overlay and widget positioning

4. **Presentation Layer**
   - Framework: Developer's choice (React, Electron, Tauri recommended)
   - Components should be dumb (receive props, emit events)
   - No business logic in UI components

### Data Persistence

- **Format**: Simple JSON file stored locally
- **Location**: User's app data directory
- **Structure**:
```json
{
  "tasks": [
    {
      "id": "uuid",
      "text": "Task description",
      "isChecked": false,
      "createdAt": "ISO timestamp"
    }
  ],
  "timer": {
    "duration": 1500,
    "lastStarted": "ISO timestamp or null"
  }
}
```

### UI/UX Specifications

#### Widget Button (Collapsed State)
- Circular button, 60px diameter
- Shift arrow icon (PNG image: `assets/shiftSymbol.png`, sized to 36px width)
- Semi-transparent background: `rgba(0, 0, 0, 0.6)` with `rgba(255, 255, 255, 0.6)` border
- Icon styled with white color filter for visibility
- Positioned at bottom-right (24px from edges)
- Hover tooltip: "Shift + Alt + ← left arrow key"
- Automatically hides when sidebar is open
- Click to open/close sidebar
- Can be hidden/shown via system tray menu

#### Expanded Sidebar
- Width: 300-350px
- Height: Full screen or adjustable
- Sections (top to bottom):
  1. Pomodoro timer (larger text, prominent)
  2. Timer controls (Start/Pause, Reset)
  3. Divider
  4. Add task input field
  5. Task list (scrollable)
  6. Clear All Tasks button (removes all tasks at once)

#### Task List Item
```
[ ] Task text here                          [🗑️]
```
- Checkbox on left
- Text in middle (editable on click/double-click)
- Trash icon on right (visible on hover or always visible)

### Notifications
- **Only one notification type**: Timer completion
- OS native notification
- No sound (or optional, user preference)
- No recurring reminders or nagware

### Platform Considerations

**Recommended Stack:**
- Electron or Tauri for desktop app
- React for UI (or vanilla JS for minimal bundle)
- No backend required (fully local)

**Cross-platform:**
- Windows, macOS, Linux support
- Handle OS-specific overlay/widget APIs

## Development Guidelines

### Code Style
- Follow clean architecture dependency rules (inner layers don't know about outer layers)
- Use dependency injection for layer boundaries
- Keep functions small and single-purpose
- Prefer composition over inheritance

### Testing Strategy
- Unit tests for domain/business logic
- Integration tests for services
- E2E tests for critical user flows

### Performance
- App should be lightweight (< 50MB memory footprint)
- Timer should tick accurately even when sidebar collapsed
- No polling (use timers/intervals efficiently)

## Implemented Features

### Keyboard Shortcuts
- **Shift + Alt + Left Arrow**: Toggles the sidebar open/closed (global shortcut, works even when app is in background)
- **Escape**: Closes the sidebar (when window is focused)

### Task Management
- Add new tasks via input field
- Check/uncheck tasks (completed items remain visible)
- Edit task text inline
- Delete individual tasks with trash icon
- **Clear All Tasks**: Button to remove all tasks at once

### Widget Behavior
- Semi-transparent design blends with desktop
- Automatically hides when sidebar opens
- Hover shows keyboard shortcut hint
- Click-through when sidebar is closed (except on widget button)

### Timer Features
- Customizable duration (default 25 minutes)
- Start/Pause/Reset controls
- Runs in background even when sidebar collapsed
- OS notification on completion

### System Tray Integration
- **System Tray Icon**: App runs in system tray (Windows), menu bar (macOS), or notification area (Linux)
- **Minimize to Tray**: Closing window minimizes to tray instead of quitting
- **Tray Context Menu**:
  - Show Don't Shift - Toggles window visibility
  - Hide/Show Widget Button - Toggles widget button visibility
  - Start/Pause Timer - Quick timer control without opening UI
  - Reset Timer - Quick reset from tray
  - Quit Don't Shift - Completely closes the app
- **Tray Icon Clicks**:
  - Single click (Windows/Linux): Toggle window visibility
  - Double click: Toggle window visibility
  - Right click: Show context menu
- **Background Operation**: App continues running with timer active when minimized to tray
- **Dynamic Menu**: Tray menu updates to show "Start Timer" or "Pause Timer" based on current state, and "Hide/Show Widget Button" based on widget visibility

### Scroll Position Memory
- Task list remembers scroll position when sidebar is closed and reopened
- No jumping to top when toggling sidebar

### Auto-Focus Task Input
- Task input field automatically receives focus when sidebar opens
- Start typing tasks immediately without clicking
- Keyboard-only workflow: Open sidebar → Type task → Press Enter → Close sidebar (all without mouse)

### Adaptive Text Colors
- Text colors automatically adjust based on background brightness
- Light backgrounds: Dark text for readability
- Dark backgrounds: Light text for readability
- Ensures proper contrast for all UI elements (labels, buttons, tasks, timer)

## Non-Goals (Out of Scope)

- Cloud sync
- Collaboration features
- Analytics or tracking
- Gamification (streaks, points, badges)
- Calendar integration
- Task categories/projects/tags
- Recurring tasks
- Mobile apps (desktop only)

## Future Considerations (Optional)

- Additional keyboard shortcuts (e.g., Shift+Right to close only, Esc to close)
- Custom timer presets (5, 15, 25, 45 minutes)
- Theme customization (light/dark)
- Multiple task lists (tabs/pages)
- Export tasks to markdown/text
²- Configurable widget position

## Getting Started

1. Set up project structure following clean architecture
2. Implement domain entities first (Task, Timer)
3. Create repository interfaces
4. Build infrastructure implementations
5. Wire up application services
6. Create UI components
7. Integrate all layers in main entry point

---

**Remember**: This app succeeds by doing less, not more. Every feature should be questioned. The goal is to be a quiet companion, not a demanding taskmaster.