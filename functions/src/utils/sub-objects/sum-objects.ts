import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {BadRequestError} from '../errors/errors';
import * as XRegExp from 'xregexp';
import moment = require('moment-timezone');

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

type Aggregator = (res: number[]) => number;

function fixDateFormat(f: string) {
  return f
    .replace('%Y', 'YYYY')
    .replace('%m', 'MM')
    .replace('%d', 'DD')
    .replace('%H', 'HH')
}

const formulaRegex: Dictionary<RegExp> = {
  TODATE: /TODATE\((.*?), ["|'](.*?)["|'], ["|'](.*?)["|']\)/g,
  REGEXP_EXTRACT: /REGEXP_EXTRACT\((.*?), ["|'](.*?)["|']\)/g
};

export function calcFormula(dimensions: any, data: Dictionary<number>[], sum: Dictionary<number>, formula: string, sumResult = true): any {
  const aggregators: Dictionary<Aggregator> = {
    SUM: (res: number[]) => Array.isArray(res) ? res.reduce((a, b) => a + b, 0) : res,
    COUNT: (res: number[]) => data.length,
    COUNT_DISTINCT: (res: number[]) => new Set(res).size,
    MAX: (res: number[]) => res.reduce((a: number, b: number) => Math.max(a, b), -Infinity),
  };

  if (formula in dimensions && !(formula in sum)) {
    return dimensions[formula];
  }

  let f = formula;

  // Fast sum if only summing a metric
  Object.entries(sum).forEach(([k, v]) => f = f.replace(`SUM(${k})`, String(v)));
  if (!/[a-zA-Z]/g.test(f)) { // If only numbers
    return eval(f);
  }

  // Aggregators
  if (Object.keys(aggregators).find(a => f.indexOf(a) > -1)) {
    let isMatch = true;
    while (isMatch) {
      isMatch = false;
      for (const [name, aggregator] of Object.entries(aggregators)) {
        if (f.indexOf(name) > -1) {
          const [parenMatch] = XRegExp.matchRecursive(f, '\\(', '\\)', 'g');
          const fullFunc = `${name}(${parenMatch})`;

          if (f.indexOf(fullFunc) > -1) {
            const res = calcFormula(dimensions, data, sum, parenMatch, false);
            f = f.replace(fullFunc, String(aggregator(res)));
            isMatch = true;
          }
        }
      }
    }

    return eval(f);
  }

  // Check date
  let match = formulaRegex.TODATE.exec(f);
  formulaRegex.TODATE.lastIndex = 0; // Reset Regex
  if (match) {
    const dim = calcFormula(dimensions, data, sum, match[1]);
    return f.replace(match[0], moment(dim, fixDateFormat(match[2])).format(fixDateFormat(match[3])));
  }

  // TODO make TODATE, REGEXP, CONCAT work recursively
  // Check RegExp
  match = formulaRegex.REGEXP_EXTRACT.exec(f);
  formulaRegex.REGEXP_EXTRACT.lastIndex = 0; // Reset Regex
  if (match) {
    const val = calcFormula(dimensions, data, sum, match[1]);
    const reg = match[2].replace(/\\\\/g, '\\');
    const subMatch = new RegExp(reg).exec(val);
    return f.replace(match[0], subMatch ? subMatch[1] : '');
  }

  // Check CASE
  if (f.indexOf('CASE') > -1 && f.indexOf('WHEN') > -1 && f.indexOf('END') > -1) {
    throw new BadRequestError('This column is not currently supported');
  }

  // Eval per row
  const orderedKeys = Object.keys(data[0]).sort((a, b) => a.length > b.length ? -1 : 1);

  const results = data.map(d => {
    let localF = formula;
    orderedKeys.forEach(k => localF = localF.replace(new RegExp(k, 'g'), String(d[k])));
    return eval(localF);
  });
  if (sumResult) {
    return results.reduce((a, b) => a + b, 0);
  }
  return results;
}

export function sumObjectsMetrics(arr: any[], metrics: string[], formulas?: Dictionary<string>) {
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
    // Sum normal metrics
    const sum = sumObjects(d.metrics);
    // Sum formulas
    if (formulas) {
      Object.entries(formulas).forEach(([field, formula]) => {
        sum[field] = calcFormula(d.original, d.metrics, sum, formula)
      });
    }

    Object.keys(sum)
      .filter(c => typeof sum[c] === 'number' && !isNaN(sum[c]))
      .forEach(c => sum[c] = Number(sum[c].toFixed(5)));
    final.push({...d.original, ...sum});
  });

  return final;
}
