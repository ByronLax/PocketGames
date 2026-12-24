import type { GameSdk } from '../../sdk/gameSdk';
import { StackTowerEngine } from './engine';

let active: StackTowerEngine | null = null;

export function mount(container: HTMLElement, sdk: GameSdk): void {
  unmount();
  active = new StackTowerEngine(container, sdk);
}

export function unmount(): void {
  active?.destroy();
  active = null;
}
