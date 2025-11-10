# Don't Shift

A minimalist productivity companion that provides a sidebar overlay and desktop widget for distraction-free focus.

## Features

- **Pomodoro Timer**: Simple 25-minute focus timer with start/pause/reset controls
- **Task List**: Flexible task management without forced workflows
- **Sidebar Overlay**: Collapsible interface that sits on top of other applications
- **Desktop Widget**: Compact always-visible view with quick access

## Tech Stack

- **Electron**: Desktop application framework
- **React**: UI library
- **TypeScript**: Type-safe development
- **Clean Architecture**: Separation of concerns with domain, application, infrastructure, and presentation layers

## Getting Started

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

This will start both the Vite dev server and Electron in development mode.

### Build

```bash
npm run build
```

### Package

```bash
npm run package
```

## Architecture

The project follows Clean Architecture principles:

```
src/
├── domain/              # Business logic (pure, no dependencies)
│   ├── entities/        # Core models (Task, Timer)
│   └── repositories/    # Repository interfaces
│
├── application/         # Application services
│   └── services/        # TaskService, TimerService
│
├── infrastructure/      # External concerns
│   ├── storage/         # File system persistence
│   └── notifications/   # OS notifications
│
├── presentation/        # UI layer
│   ├── components/      # React components
│   └── styles/          # CSS files
│
└── main/               # Electron main process
```

## Philosophy

- **Non-intrusive**: Tools available when needed, invisible when not
- **User autonomy**: No forced workflows or notifications
- **Simplicity**: Only essential features, zero bloat
- **Persistence**: Full control over your data (stored locally)

## License

MIT
