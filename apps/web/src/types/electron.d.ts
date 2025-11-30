export interface ElectronAPI {
  platform: string;
  minimize: () => void;
  maximize: () => void;
  close: () => void;
  onMaximized: (callback: (isMaximized: boolean) => void) => void;
  removeMaximizedListener: () => void;
}

declare global {
  interface Window {
    electron?: ElectronAPI;
  }
}

export {};
