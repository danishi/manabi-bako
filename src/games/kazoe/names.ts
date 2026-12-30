/** 数えるものの名前とアクセント */
export const NAMES = {
  hiyoko: ['ひよこ', 0], ringo: ['りんご', 0], kaeru: ['かえる', 0], buta: ['ぶた', 0], neko: ['ねこ', 1], usagi: ['うさぎ', 0], kuma: ['くま', 2], ichigo: ['いちご', 0],
} as const;
export type CritterId = keyof typeof NAMES;
