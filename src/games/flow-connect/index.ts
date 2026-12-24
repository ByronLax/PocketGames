import type { GameSdk } from '../../sdk/gameSdk';
import { FlowConnectEngine } from './engine';

let activeEngine: FlowConnectEngine | null = null;

export function mount(container: HTMLElement, sdk: GameSdk): void {
  unmount();
  activeEngine = new FlowConnectEngine(container, sdk);
}

export function unmount(): void {
  if (activeEngine) {
    activeEngine.destroy();
    activeEngine = null;
  }
}
