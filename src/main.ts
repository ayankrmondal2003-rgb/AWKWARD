import '@fontsource/rozha-one/latin-400.css'; import '@fontsource/hind/latin-500.css'; import '@fontsource/hind/latin-600.css'; import '@fontsource/hind/latin-700.css';
import '@fontsource/lilita-one/latin-400.css';
import './ui/style.css';
import { unreachable } from './game/core/createWorld';
import { load } from './game/systems/persistence';
import { lookFor } from './game/config/wardrobe';
import { View } from './render/scene';
import { App } from './ui/app';
const fail = (t: string) => { const p = document.getElementById('boot'); if (p) p.textContent = t; };
try {
  const bad = unreachable(); if (bad.length) console.error('Unreachable anchors', bad); const sv = load(), s = sv.settings;
  const view = new View(document.getElementById('game') as HTMLCanvasElement, { quality: s.quality, reducedMotion: s.reducedMotion, cones: s.cones }, sv.world, lookFor(sv.looks, sv.world)), app = new App(view);
  if (new URLSearchParams(location.search).has('debug')) Object.assign(window, { awkward: app });
} catch (e) { console.error(e); fail('This game needs WebGL. Try a current version of Chrome, Edge, Firefox or Safari.'); }
