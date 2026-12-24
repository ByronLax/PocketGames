import type { GameSdk } from '../../sdk/gameSdk';
import { TileMatchEngine } from './engine';

let activeEngine: TileMatchEngine | null = null;

export function mount(container: HTMLElement, sdk: GameSdk): void {
  unmount();
  activeEngine = new TileMatchEngine(container, sdk);
}

export function unmount(): void {
  if (activeEngine) {
    activeEngine.destroy();
    activeEngine = null;
  }
}
