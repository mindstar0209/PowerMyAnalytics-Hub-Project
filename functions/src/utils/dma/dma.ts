const DMA_CODES = require('./codes.json');

export function dmaName2Code(name: string) {
  const dmaName = name.toUpperCase();
  const dmaNameSpace = dmaName.split('-').join(' - ').split('&').join(' & ');

  return DMA_CODES[dmaNameSpace] || DMA_CODES[dmaName] || 0;
}
