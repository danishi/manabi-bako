import { KanaGame } from '../_shared/KanaGame';
import type { TurnProps } from '../types';

export default function Game(props: TurnProps) {
  return <KanaGame script="hira" {...props} />;
}
