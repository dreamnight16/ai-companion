/**
 * React Native StorageAdapter — companion-engine 平台 I/O 的移动端实现
 * 使用 react-native-fs (RNFS) 提供持久化文件存储。
 *
 * 引擎在 initDataRoot 之后传入的是绝对路径；仍兼容相对路径，便于测试和旧调用。
 */

import RNFS from "react-native-fs";
import type { StorageAdapter } from "@sixtdreamnight/companion-engine";

const DATA_ROOT = RNFS.DocumentDirectoryPath + "/yumema";

function resolvePath(p: string): string {
  return p.startsWith("/") ? p : DATA_ROOT + "/" + p;
}

function parentDir(full: string): string {
  return full.replace(/\/+$/, "").split("/").slice(0, -1).join("/");
}

async function ensureDir(dir: string): Promise<void> {
  if (!dir || dir === "/") return;
  const parent = parentDir(dir);
  if (parent && parent !== "/" && !(await RNFS.exists(parent))) {
    await ensureDir(parent);
  }
  if (!(await RNFS.exists(dir))) {
    await RNFS.mkdir(dir);
  }
}

async function removeDir(full: string, recursive?: boolean): Promise<void> {
  if (recursive) {
    const items = await RNFS.readDir(full);
    for (const item of items) {
      if (item.isDirectory()) {
        await removeDir(item.path, true);
      } else {
        await RNFS.unlink(item.path);
      }
    }
  }
  await RNFS.unlink(full);
}

export const rnStorage: StorageAdapter = {
  read: async (p: string) => RNFS.readFile(resolvePath(p), "utf8"),

  write: async (p: string, d: string) => {
    const full = resolvePath(p);
    await ensureDir(parentDir(full));
    await RNFS.writeFile(full, d, "utf8");
  },

  exists: (p: string) => RNFS.exists(resolvePath(p)),

  mkdir: (p: string) => ensureDir(resolvePath(p)),

  readdir: (p: string) =>
    RNFS.readDir(resolvePath(p)).then((files) => files.map((f) => f.name)),

  unlink: (p: string) => RNFS.unlink(resolvePath(p)),

  rmdir: (p: string, o?: { recursive?: boolean }) =>
    removeDir(resolvePath(p), o?.recursive),

  stat: async (p: string) => {
    const s = await RNFS.stat(resolvePath(p));
    return { size: Number(s.size), isDirectory: s.isDirectory() };
  },

  writeAtomic: async (p: string, d: string) => {
    const full = resolvePath(p);
    await ensureDir(parentDir(full));
    const tmp = full + "." + Date.now() + ".tmp";
    await RNFS.writeFile(tmp, d, "utf8");
    await RNFS.moveFile(tmp, full);
  },
};
