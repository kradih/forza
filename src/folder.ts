import type { Language } from './i18n';
import { native } from './native';
import { del, get, set } from 'idb-keyval';
import { backupSchema, merge, type Backup } from './model.ts';

type Mode = { mode: 'readwrite' };
type Directory = FileSystemDirectoryHandle & {
  requestPermission(options: Mode): Promise<PermissionState>;
  queryPermission(options: Mode): Promise<PermissionState>;
};
const mode: Mode = { mode: 'readwrite' };
const browser = window as Window & { showDirectoryPicker?: (options: Mode) => Promise<Directory> };
export const folderSupported = Boolean(native || browser.showDirectoryPicker);

export class FolderError extends Error {
  constructor(
    readonly reason: 'permissionError' | 'readError',
    readonly filename = '',
  ) {
    super(reason);
  }
}

export class Folder {
  private handle?: Directory;
  async restore() {
    if (native) return (await native.status()).name;
    this.handle = await get<Directory>('folder');
    return this.handle?.name;
  }
  async choose(language: Language) {
    if (native) return (await native.choose({ language })).name;
    const directory = await browser.showDirectoryPicker!(mode);
    await set('folder', directory);
    this.handle = directory;
    return directory.name;
  }
  async forget() {
    if (native) await native.forget();
    else await del('folder');
    this.handle = undefined;
  }
  private async files(manual: boolean) {
    if (native) return (await native.read()).files;
    const dir = this.handle!;
    const permission = manual ? await dir.requestPermission(mode) : await dir.queryPermission(mode);
    if (permission !== 'granted') throw new FolderError('permissionError');
    const files: Record<string, string> = {};
    for await (const [name, handle] of dir.entries()) {
      if (handle.kind !== 'file' || !/^forza-[0-9a-f-]{36}\.json$/.test(name)) continue;
      files[name] = await (await (handle as FileSystemFileHandle).getFile()).text();
    }
    return files;
  }
  async sync(device: string, local: Backup, manual: boolean) {
    const name = 'forza-' + device + '.json';
    const files = await this.files(manual);
    let result = local;
    for (const [filename, contents] of Object.entries(files)) {
      if (!contents && filename === name) continue;
      try {
        result = merge(result, backupSchema.parse(JSON.parse(contents)));
      } catch {
        throw new FolderError('readError', filename);
      }
    }
    const data = JSON.stringify(result);
    // Each installation only writes its own file, avoiding cross-device overwrites.
    if (data !== files[name]) {
      if (native) await native.write({ name, data });
      else {
        const handle = await this.handle!.getFileHandle(name, { create: true });
        const writer = await handle.createWritable();
        await writer.write(data);
        await writer.close();
      }
    }
    return result;
  }
}
