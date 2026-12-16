export const STEMS: readonly ['engine', 'exhaust', 'intake', 'turbo', 'supercharger', 'transmission', 'pops', 'chassis'];

export class EngineDSP {
  constructor(rate: number, options: {
    rpm: number;
    gear: number;
    params: Record<string, number | string | boolean>;
  });
  gear: number;
  trigger(type: 'shift', gear: number): void;
  render(outputs: Float32Array[][], frames: number, rpm: number, load: number, shifting: boolean): void;
}
