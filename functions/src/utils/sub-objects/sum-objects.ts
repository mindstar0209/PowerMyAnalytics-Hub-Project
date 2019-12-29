import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';

export function sumObjects(arr: any[]) {
  const newObject: Dictionary = {};
  arr.forEach(o => {
    Object.keys(o).forEach(k => {
      if (!(k in newObject)) {
        newObject[k] = 0
      }
      newObject[k] += o[k];
    })
  });
  return newObject;
}

export function sumObjectsMetrics(arr: any[], metrics: string[]) {
  const metricsSet = new Set(metrics);

  const dimensionsSet = new Set<string>();
  arr.forEach(o => Object.keys(o).forEach(d => {
    if (!metricsSet.has(d) && !dimensionsSet.has(d)) {
      dimensionsSet.add(d);
    }
  }));

  const dimensions = Array.from(dimensionsSet);


  const index: Dictionary = {};
  arr.forEach(o => {
    const key = dimensions.map(d => o[d]).join('----');
    if (!(key in index)) {
      index[key] = {
        original: o,
        metrics: []
      };
    }
    const oMetrics: Dictionary<number> = {};
    metrics.forEach(m => oMetrics[m] = Number(o[m]) || 0);
    index[key].metrics.push(oMetrics);
  });

  const final: Dictionary[] = [];
  Object.keys(index).forEach(k => {
    const d = index[k];
    const sum = sumObjects(d.metrics);
    Object.keys(sum).forEach(c => sum[c] = Number(sum[c].toFixed(5)));
    final.push({...d.original, ...sum});
  });

  return final;
}
