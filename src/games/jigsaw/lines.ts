import { mark, markNo } from '../../text/accent';
import { PICTURES } from './pictures';

type Pic = { name: string; accent: number };
export const ask = (p: Pic) => `${markNo(p.name, p.accent)} え＼を つくろ＼う！`;
export const yes = (p: Pic) => `${mark(p.name, p.accent)}！`;

export const all = () => PICTURES.flatMap((p) => [ask(p), yes(p)]);
