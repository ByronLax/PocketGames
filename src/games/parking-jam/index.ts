import type { GameSdk } from '../../sdk/gameSdk';
import { ParkingJamEngine } from './engine';

let active: ParkingJamEngine | null = null;

export function mount(container: HTMLElement, sdk: GameSdk): void {
  unmount();
  active = new ParkingJamEngine(container, sdk);
}

export function unmount(): void {
  active?.destroy();
  active = null;
}
