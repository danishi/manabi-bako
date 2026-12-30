export const ASK = 'おなじ おとの なかま＼は ど＼れ？';
export const DONE = 'ぜ＼んぶ なか＼よし！';
export const askPair = (c: string) => `「${c}」と おなじ おと＼は ど＼れ？`;
export const joined = (c: string) => `「${c}」！`;

export const all = () => [ASK, DONE, askPair('か'), joined('か')];
