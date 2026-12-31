import type { Gift } from '../../../shared/types.ts';
import type { Audio } from '../effects/audio.ts';
import type { Glitch } from '../effects/glitch.ts';
import type { Scope } from './scope.ts';

export type State = 'envelope' | 'horse' | 'chase' | 'counter' | 'sky' | 'blessing';

/** ข้อมูลที่อยู่ข้ามหน้า */
export interface Session {
  chaseStartedAt: number | null;
  title: string | null; // ฉายาพี่น้อง
  finaleSeen: boolean;
}

export interface Context {
  gift: Gift;
  root: HTMLElement;
  glitch: Glitch;
  audio: Audio;
  scope: Scope;
  session: Session;
  reducedMotion: boolean;
  goTo: (next: State) => void;
}

export type Screen = (ctx: Context) => void;
