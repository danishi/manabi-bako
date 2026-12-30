import { createStore, del, get, set } from 'idb-keyval';
import type { StateStorage } from 'zustand/middleware';

/**
 * 端末内だけに保存するストレージ。
 * IndexedDB が使えない環境（プライベートブラウズ等）では localStorage に、
 * それも使えなければメモリに退避する。外部には一切送らない。
 */
let idbStore: ReturnType<typeof createStore> | null = null;
const memory = new Map<string, string>();

function idb() {
  if (idbStore) return idbStore;
  if (typeof indexedDB === 'undefined') return null;
  try {
    idbStore = createStore('manabi-bako', 'kv');
    return idbStore;
  } catch {
    return null;
  }
}

function ls(): Storage | null {
  try {
    const s = globalThis.localStorage;
    const k = '__manabi_probe__';
    s.setItem(k, '1');
    s.removeItem(k);
    return s;
  } catch {
    return null;
  }
}

async function readIdb(name: string): Promise<string | undefined> {
  const store = idb();
  if (!store) return undefined;
  try {
    return await get<string>(name, store);
  } catch {
    // iOS は、復帰した直後に 1 回だけ失敗することがある
    return await get<string>(name, store).catch(() => undefined);
  }
}

/**
 * ふだんは IndexedDB。書けなかったときだけ localStorage に退避する。
 * 退避したもののほうが必ず新しいので、読むときは先に見る（IndexedDB に書けたら消す）。
 */
export const deviceStorage: StateStorage = {
  async getItem(name) {
    return ls()?.getItem(name) ?? memory.get(name) ?? (await readIdb(name)) ?? null;
  },
  async setItem(name, value) {
    const store = idb();
    if (store) {
      try {
        await set(name, value, store);
        ls()?.removeItem(name);
        memory.delete(name);
        return;
      } catch {
        /* 下で退避する */
      }
    }
    const s = ls();
    if (s) s.setItem(name, value);
    else memory.set(name, value);
  },
  async removeItem(name) {
    const store = idb();
    if (store) await del(name, store).catch(() => undefined);
    ls()?.removeItem(name);
    memory.delete(name);
  },
};
