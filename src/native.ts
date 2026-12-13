import type { Language } from './i18n';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { invoke, isTauri } from '@tauri-apps/api/core';

interface NativeFolder {
  choose(options: { language: Language }): Promise<{ name: string }>;
  status(): Promise<{ name?: string }>;
  read(): Promise<{ files: Record<string, string> }>;
  write(options: { name: string; data: string }): Promise<void>;
  forget(): Promise<void>;
  exportBackup(options: { data: string; language: Language }): Promise<void>;
}

// The WebView never receives the selected path. The native host opens the
// chooser and limits subsequent automatic access to its Forza snapshots.
const desktop: NativeFolder = {
  async choose(options) {
    const name = await invoke<string | null>('choose_folder', options);
    if (!name) throw new DOMException('', 'AbortError');
    return { name };
  },
  async status() {
    return { name: (await invoke<string | null>('folder_status')) ?? undefined };
  },
  async read() {
    return { files: await invoke<Record<string, string>>('read_snapshots') };
  },
  write: (options) => invoke<void>('write_snapshot', options),
  forget: () => invoke<void>('forget_folder'),
  exportBackup: (options) => invoke<void>('export_backup', options),
};

export const native = isTauri()
  ? desktop
  : Capacitor.getPlatform() === 'ios'
    ? registerPlugin<NativeFolder>('WorkoutFolder')
    : null;
