import * as DMA_CODES from './codes.json';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';


export function dmaName2Code(name: string): number {
  const dmaName = name.toUpperCase();
  const dmaNameSpace = dmaName.split('-').join(' - ').split('&').join(' & ');

  const codes: Dictionary<number> = DMA_CODES as Dictionary<number>;
  return codes[dmaNameSpace] || codes[dmaName] || 0;
}
