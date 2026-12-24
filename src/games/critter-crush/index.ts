import type { GameSdk } from '../../sdk/gameSdk';
import { CritterCrushEngine } from './engine';

let activeEngine: CritterCrushEngine | null = null;

export function mount(container: HTMLElement, sdk: GameSdk): void {
  unmount();
  activeEngine = new CritterCrushEngine(container, sdk);
}

export function unmount(): void {
  if (activeEngine) {
    activeEngine.destroy();
    activeEngine = null;
  }
}
