import { mark } from '../../text/accent';
import { SHAPES, type ShapeId } from './shapes';

const name = (id: ShapeId) => mark(SHAPES[id].name, SHAPES[id].accent);
export const ASK = 'おなじ かたちの あな＼に いれてね！';
export const DONE = 'ぴった＼り！';
export const placed = (id: ShapeId) => `${name(id)}！`;
export const itIs = (id: ShapeId) => `これは ${name(id)}`;

export const all = () => [ASK, DONE, ...(Object.keys(SHAPES) as ShapeId[]).flatMap((id) => [placed(id), itIs(id)])];
