/** 遊びの外の読み上げ文（＼ と空白の意味は `src/text/accent.ts`） */
export const LINES = {
  hello: 'まなび＼ばこ！ ど＼れで あそぶ？',
  knock: 'ハ＼コちゃんを と＼んとん してね！',
  sticker: 'あたらし＼い シ＼ール！',
  shiny: 'きらきらシ＼ール！',
  rest: 'たくさ＼ん あそんだね。 ハ＼コちゃんは ひと＼やすみ。 め＼も やすめよ＼うね。',
  book: 'シ＼ールを おすと おと＼が なるよ！',
  bookEmpty: 'あそぶと シ＼ールが もらえるよ！',
};
export const PRAISE = ['すご＼い！', 'やったね！', 'その ちょうし！', 'ばっち＼り！', 'かっこい＼い！'];

export const all = () => [...Object.values(LINES), ...PRAISE];
