/** ฉากงานวัดเป็นชั้นภาพ {mood}-{layer} เรียงจากหลังไปหน้า */
import { h, image } from '../core/dom.ts';

export type Mood = 'day' | 'hack' | 'dark' | 'night';

const BACK = ['water', 'temple', 'stalls', 'gate', 'ground'];
const LANTERNS = [[5, 3.0], [19, 4.6], [33.5, 3.9], [50.5, 3.9], [65, 4.6], [79, 3.0]] as const;

export const moodLayers = (mood: Mood) => [`${mood}-sky.jpg`, ...BACK.map((name) => `${mood}-${name}.webp`)];

function lantern([x, y]: readonly [number, number], index: number) {
  const el = h('div', 'lantern', image('glow-lantern.webp', 'glow'), image('lantern-off.webp', 'off'), image('lantern-on.webp', 'on'));
  Object.assign(el.style, { left: `${x - 1}%`, top: `${y}%`, animationDelay: `-${index * 0.7}s` });
  return el;
}

function rope() {
  const template = document.createElement('template');
  template.innerHTML = '<svg id="rope" viewBox="0 0 390 120"><path d="M-5 12Q97 70 195 12Q293 70 395 12"/></svg>';
  return template.content.firstChild as SVGElement;
}

interface Options {
  lanterns?: boolean;
  actors?: HTMLElement[];
  overlays?: HTMLElement[];
}

/** คืน element ของโคม เพื่อให้หน้าจอสั่งดับได้ */
export function showScene(mood: Mood, { lanterns = false, actors = [], overlays = [] }: Options = {}) {
  const scene = document.getElementById('scene')!;
  const lamps = lanterns ? LANTERNS.map(lantern) : [];
  const background = h('div', 'fade',
    ...moodLayers(mood).slice(0, 1).map((name) => image(name, 'layer')),
    image('glow-moon.webp', 'moon-glow'), image('moon.webp', 'moon'),
    ...moodLayers(mood).slice(1).map((name) => image(name, 'layer')),
    ...(lanterns ? [rope()] : []), ...lamps);
  scene.dataset.mood = mood;
  scene.replaceChildren(background, ...actors, ...overlays);
  return lamps;
}

/** แพะอยู่ซ้าย ม้าอยู่ขวา */
export function duo(horse: 'horse-evil' | 'horse-happy') {
  const foe = h('div', 'actor foe', image(`${horse}.webp`, 'body'));
  if (horse === 'horse-evil') foe.append(image('glow-eye.webp', 'eye'));
  return [h('div', 'actor goat', image('goat.webp', 'body')), foe];
}
