import type { Screen, State } from '../core/types.ts';
import { blessing } from './blessing.ts';
import { chase } from './chase.ts';
import { counter } from './counter.ts';
import { envelope } from './envelope.ts';
import { horse } from './horse.ts';
import { sky } from './sky.ts';

export const screens: Record<State, Screen> = { envelope, horse, chase, counter, sky, blessing };
