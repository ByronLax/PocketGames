import type { GameSdk } from '../../sdk/gameSdk';
import { Merge2048Engine } from './engine';

let active: Merge2048Engine | null = null;

export function mount(container: HTMLElement, sdk: GameSdk): void {
  unmount();
  active = new Merge2048Engine(container, sdk);
}

export function unmount(): void {
  active?.destroy();
  active = null;
}
