# VERO Desktop Application

Electron desktop wrapper for the VERO Intelligence platform.

## Architecture

- **Frameless Window**: Custom dark titlebar with native window controls
- **Security**: Context isolation enabled, node integration disabled
- **IPC Communication**: Secure preload script for window controls
- **Linux Support**: Automatic --no-sandbox flag handling

## Development

### Prerequisites

Ensure the web app is running on port 53000:

```bash
# From vero root directory
pnpm dev:web
```

### Build and Run

```bash
# Build TypeScript
pnpm build:desktop

# Run Electron app
pnpm dev:desktop
```

### Environment Variables

- `VERO_WEB_URL` - Web app URL (default: `http://localhost:53000`)
- `NODE_ENV` - Set to `production` for production builds

## Window Configuration

- **Size**: 1400x900 (default)
- **Minimum**: 1200x800
- **Frame**: Frameless with hidden titlebar
- **Theme**: Dark mode enforced
- **Background**: `#0a0a0a`

## IPC Handlers

The following IPC channels are available from the renderer process:

```typescript
window.electron.minimize(); // Minimize window
window.electron.maximize(); // Toggle maximize/restore
window.electron.close(); // Close window
window.electron.platform; // Get current platform
window.electron.onMaximized((isMaximized) => {}); // Listen for maximize state
```

## Linux Considerations

On Linux systems with `kernel.unprivileged_userns_clone=0`, the app automatically appends the `--no-sandbox` flag to prevent Electron crashes.

## File Structure

```
apps/desktop/
├── src/
│   ├── main.ts      - Electron main process
│   └── preload.ts   - IPC preload script
├── dist/            - Compiled JavaScript
├── package.json
└── tsconfig.json
```

## Security Features

- Context isolation enabled
- Node integration disabled
- Sandbox mode enabled
- Web security enforced
- No insecure content allowed
- Secure IPC communication via contextBridge

## Production Build

For production deployment, update `NODE_ENV` and configure the web app URL:

```bash
NODE_ENV=production VERO_WEB_URL=https://your-domain.com pnpm dev:desktop
```
