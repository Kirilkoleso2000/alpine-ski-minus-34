import '@fontsource-variable/manrope';
import '@fontsource-variable/oswald';
import './ui/styles.css';
import './ui/panels.css';
import { AlpineSkiGame } from './core/game';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
const uiRoot = document.getElementById('ui-root') as HTMLElement | null;

if (!canvas || !uiRoot) {
  throw new Error('ALPINE SKI // −34°: missing #game-canvas or #ui-root');
}

new AlpineSkiGame(canvas, uiRoot);
