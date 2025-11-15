import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("electron", {
  platform: process.platform,
  minimize: () => ipcRenderer.send("window-minimize"),
  maximize: () => ipcRenderer.send("window-maximize"),
  close: () => ipcRenderer.send("window-close"),
  onMaximized: (callback: (isMaximized: boolean) => void) => {
    ipcRenderer.on("window-maximized", (_event, isMaximized) =>
      callback(isMaximized),
    );
  },
  removeMaximizedListener: () => {
    ipcRenderer.removeAllListeners("window-maximized");
  },
});

declare global {
  interface Window {
    electron: {
      platform: string;
      minimize: () => void;
      maximize: () => void;
      close: () => void;
      onMaximized: (callback: (isMaximized: boolean) => void) => void;
      removeMaximizedListener: () => void;
    };
  }
}
