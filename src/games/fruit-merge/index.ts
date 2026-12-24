import type { GameSdk } from '../../sdk/gameSdk';
import { FruitMergeEngine } from './engine';

let activeEngine: FruitMergeEngine | null = null;

export function mount(container: HTMLElement, sdk: GameSdk): void {
  unmount();
  activeEngine = new FruitMergeEngine(container, sdk);
}

export function unmount(): void {
  if (activeEngine) {
    activeEngine.destroy();
    activeEngine = null;
  }
}
