import type { GameSdk } from '../../sdk/gameSdk';
import { BlockBlastEngine } from './engine';

let activeEngine: BlockBlastEngine | null = null;

export function mount(container: HTMLElement, sdk: GameSdk): void {
  unmount();
  activeEngine = new BlockBlastEngine(container, sdk);
}

export function unmount(): void {
  if (activeEngine) {
    activeEngine.destroy();
    activeEngine = null;
  }
}
