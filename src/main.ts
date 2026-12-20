import './ui/style.ts';
import { loadCore } from './assets/registry.ts';
import './assets/anim/index.ts';
import { audio } from './audio/engine.ts';
import { readLayout } from './game/input.ts';
import { save } from './game/save.ts';
import { app } from './ui/app.ts';
import { menuScreen, titleScreen } from './ui/screens/menu.ts';

async function boot(): Promise<void> {
  const q = new URLSearchParams(location.search), dev = import.meta.env.DEV;
  app.init(); document.getElementById('boot')?.remove();
  await Promise.all([loadCore(), audio.loadManifests(), readLayout(), document.fonts?.ready]);
  void audio.preload();
  // shortcuts for development and screenshots: ?go=shop, ?go=arena, ...
  const go = dev ? q.get('go') : null;
  if (go) { Object.assign(globalThis, { app, save }); const { jump } = await import('./dev/jump.ts'); await jump(go, q); (globalThis as unknown as { __ready: boolean }).__ready = true; return; }
  await app.go(() => titleScreen());
  void menuScreen;
}
void boot();
