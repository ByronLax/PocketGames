import type { GameSdk } from '../../sdk/gameSdk';
import { WaterSortEngine } from './engine';

let activeEngine: WaterSortEngine | null = null;

export function mount(container: HTMLElement, sdk: GameSdk): void {
  unmount();
  activeEngine = new WaterSortEngine(container, sdk);
}

export function unmount(): void {
  if (activeEngine) {
    activeEngine.destroy();
    activeEngine = null;
  }
}
