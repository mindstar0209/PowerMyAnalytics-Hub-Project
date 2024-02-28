import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import moment from 'moment-timezone';

function balancedParenthesis(str: string) {
  let startIndex = null;
  let parenCounter = 0;
  for (let i = 0; i < str.length; i++) {
    if (str.charAt(i) === '(') {
      if (startIndex === null) {
        startIndex = i;
      }
      parenCounter++;
    }
    if (str.charAt(i) === ')') {
      parenCounter--;

      if (startIndex !== null && parenCounter === 0) {
        return str.slice(startIndex + 1, i);
      }
    }
  }

  throw new Error('No balanced parenthesis');
}

function getArgs(str: string) {
  const args = [];
  let lastArg = '';
  let parenCounter = 0;
  let isQuotes = false;
  for (const c of str) {
    if (c === ',' && parenCounter === 0 && !isQuotes) {
      args.push(lastArg);
      lastArg = '';
    } else {
      lastArg += c;
      if (c === '(') {
        parenCounter++;
      }
      if (c === ')') {
        parenCounter--;
      }
      if (c === "'") {
        isQuotes = !isQuotes;
      }
    }
  }
  args.push(lastArg);
  return args.map(arg => arg.trim());
}

export function sumObjects(arr: any[]) {
  const newObject: Dictionary = {};
  arr.forEach(o => {
    Object.keys(o).forEach(k => {
      if (!(k in newObject)) {
        newObject[k] = 0;
      }
      newObject[k] += o[k];
    });
  });
  return newObject;
}

function fixDateFormat(f: string) {
  return f.replace('%Y', 'YYYY').replace('%m', 'MM').replace('%d', 'DD').replace('%H', 'HH');
}

function getFuncAndArgs(name: string, formula: string): [string, string[]] | null {
  const fIndex = formula.indexOf(name + '(');
  if (fIndex === -1) {
    return null;
  }

  const parenMatch = balancedParenthesis(formula.slice(fIndex));
  const fullFunc = `${name}(${parenMatch})`;

  if (formula.indexOf(fullFunc) === -1) {
    return null;
  }

  return [fullFunc, getArgs(parenMatch)];
}

const formulaRegex: Dictionary<RegExp> = {
  TODATE: /TODATE\((.*?), ["|'](.*?)["|']\)/g,
  REGEXP_EXTRACT: /REGEXP_EXTRACT\((.*?), ["|'](.*?)["|']\)/g,
  CASE: /CASE (.*) ELSE (.*) END/g,
  CAST: /CAST\((.*) AS (.*)\)/g,
};

const DEBUG = false;

export function calcFormula(
  dimensions: Dictionary,
  data: Dictionary<number>[],
  sum: Dictionary<number>,
  formula: string,
  sumResult = true
): any {
  if (DEBUG) {
    console.log('dimensions', dimensions);
    console.log('data', data);
    console.log('sum', sum);
    console.log('formula', formula);
    console.log('sumResult', sumResult);
    console.log('\n');
  }

  const SUM = (res: number[]) => (Array.isArray(res) ? res.reduce((a, b) => a + b, 0) : res);
  const COUNT = (res: number[]) => res.length;
  const CURRENT_DATETIME = () => new Date().getTime();

  const aggregators = {
    SUM,
    COUNT,
    AVG: (res: number[]) => SUM(res) / COUNT(res),
    COUNT_DISTINCT: (res: any[]) => (Array.isArray(res) ? new Set(res.filter(Boolean)).size : 1),
    NARY_MAX: (arg0: number, arg1: number) => Math.max(arg0, arg1),
    MAX: (res: number[]) => res.reduce((a: number, b: number) => Math.max(a, b), -Infinity),
    CONCAT: (...args: string[]) => '"' + args.reduce((a, b) => String(a) + b, '') + '"',
    LENGTH: (arg: string | null) => (arg ? String(arg).length : 0),
    QUARTER: (arg: string | null) => (arg ? moment(arg, 'YYYYMMDD').format('Q') : null),
    YEARWEEK: (arg: string | null) => (arg ? moment(arg, 'YYYYMMDD').format('GGGGWW') : null),
    WEEK: (arg: string | null) => (arg ? moment(arg, 'YYYYMMDD').format('W') : null),
    WEEKDAY: (arg: string | null) => (arg ? moment(arg, 'YYYYMMDD').day() : null),
    HOUR: (arg: string | null) => (arg ? moment(arg, 'YYYYMMDD HH').format('H') : null),
    CURRENT_DATETIME,
    DATETIME_DIFF: (
      currentTime: number,
      createDate: string // currently it only calculate the diff by hours
    ) => (createDate ? Math.round((currentTime - new Date(createDate).getTime()) / 3600000) : null),
  };

  if (formula.charAt(0) === '"' && formula.charAt(formula.length - 1) === '"') {
    return formula.substr(1, formula.length - 2);
  }

  if (formula in dimensions) {
    // Actual dimensions. One value each row
    if (!(formula in sum) || isNaN(dimensions[formula])) {
      return dimensions[formula];
    } else {
      // Auxiliary dimensions. Many values each row
      return data.map(row => row[formula]);
    }
  }

  if (formula.trim().toLowerCase() === 'null') {
    return null;
  }

  let f = formula;

  // Fast sum if only summing a metric
  Object.entries(sum).forEach(([k, v]) => (f = f.replace(new RegExp(`SUM\\(${k}\\)`, 'g'), String(v))));

  if (!/[a-zA-Z]/g.test(f) || /[+-]?\d(\.\d+)?[Ee][+-]?\d+/.test(f)) {
    // If only numbers (or scientific notation)
    return eval(f);
  }

  // Aggregators
  if (Object.keys(aggregators).find(a => f.indexOf(a + '(') > -1)) {
    let isMatch = true;
    while (isMatch) {
      isMatch = false;
      for (const [name, aggregator] of Object.entries(aggregators)) {
        // Repeat this formula until no longer found
        let findFunc = getFuncAndArgs(name, f);
        while (findFunc) {
          const [fullFunc, strArgs] = findFunc;

          const args = strArgs.map(arg => calcFormula(dimensions, data, sum, arg, name === 'NARY_MAX'));

          if (DEBUG) {
            console.log('aggregator', aggregator);
            console.log('args', args);
            console.log('fullFunc', fullFunc);
          }

          // @ts-ignore
          f = f.replace(fullFunc, String(aggregator(...args)));
          isMatch = true;

          findFunc = getFuncAndArgs(name, f);
        }
      }
    }

    return calcFormula(dimensions, data, sum, f);
  }

  // Check date
  let match = formulaRegex.TODATE.exec(f);
  formulaRegex.TODATE.lastIndex = 0; // Reset Regex
  if (match) {
    const dim = calcFormula(dimensions, data, sum, match[1]);
    return f.replace(match[0], moment(dim, 'YYYYMMDDHH').format(fixDateFormat(match[2])));
  }

  // Check CAST
  match = formulaRegex.CAST.exec(f);
  formulaRegex.CAST.lastIndex = 0; // Reset Regex
  if (match) {
    const casters: Dictionary = {NUMBER: Number, TEXT: String};
    const res = casters[match[2]](calcFormula(dimensions, data, sum, match[1]));
    return match[0] === f ? res : calcFormula(dimensions, data, sum, f.replace(match[0], res));
  }

  // Check RegExp
  const findFunc = getFuncAndArgs('REGEXP_EXTRACT', f);
  if (findFunc) {
    const [fullFunc, strArgs] = findFunc;

    const val = calcFormula(dimensions, data, sum, strArgs[0]);
    const reg = strArgs[1]
      .replace(/\\\\/g, '\\') // Fix slashes
      .replace(/^["']|["']$/g, ''); // remove string quotes
    const subMatch = new RegExp(reg).exec(val);

    return f.replace(fullFunc, subMatch ? subMatch[1] : '');
  }

  // Check CASE
  match = formulaRegex.CASE.exec(f);
  formulaRegex.CASE.lastIndex = 0; // Reset Regex
  if (match) {
    const defaultValue = match[2];
    const whens = match[1]
      .split('WHEN ')
      .map(s => s.trim())
      .filter(s => s.length > 0);
    for (const when of whens) {
      const [conditionsString, result] = when.split(' THEN ').map(s => s.trim());

      const conditions = conditionsString.split(' AND ').map(s => s.trim());
      const isCond = conditions
        .map(condition => {
          const [left, type, right] = (/(.*?)(=|!=|>|<)(.*)/g.exec(condition) as string[])
            .map(s => s.trim())
            .slice(1, 4);

          const leftVal = calcFormula(dimensions, data, sum, left, false);
          const rightVal = calcFormula(dimensions, data, sum, right, false);

          switch (type) {
            case '=':
              if (leftVal === rightVal) {
                return true;
              }
              break;
            case '!=':
              if (leftVal !== rightVal) {
                return true;
              }
              break;
            case '>':
              if (leftVal > rightVal) {
                return true;
              }
              break;
            case '<':
              if (leftVal < rightVal) {
                return true;
              }
              break;
            default:
              throw new Error('Unknown condition type');
          }
          return false;
        })
        .reduce((a, b) => a && b, true);

      if (isCond) {
        return f.replace(match[0], calcFormula(dimensions, data, sum, result));
      }
    }

    return f.replace(match[0], calcFormula(dimensions, data, sum, defaultValue));
  }

  if (data.length === 0) {
    return [];
  }

  // Eval per row
  const orderedKeys = Object.keys(data[0]).sort((a, b) => (a.length > b.length ? -1 : 1));

  const results = data.map(d => {
    let localF = formula;
    orderedKeys.forEach(k => (localF = localF.replace(new RegExp(k, 'g'), String(d[k]))));
    return eval(localF);
  });

  if (sumResult) {
    return results.reduce((a, b) => a + b, 0);
  }
  return results;
}

export function calcDimensionsFormulas(
  arr: any[],
  metrics: string[],
  auxDimensions: Set<string>,
  formulas?: Dictionary<string>
) {
  const metricsSet = new Set(metrics);

  // First, calc formulas for dimensions only
  if (formulas) {
    for (let i = 0; i < Object.keys(formulas).length; i++) {
      // repeat multiple times so formulas order doesn't matter
      Object.entries(formulas).forEach(([f, formula]) => {
        if (!metricsSet.has(f)) {
          arr.forEach(o => (o[f] = calcFormula(o, [], {}, formula)));
        } else if (formula.includes('CASE')) {
          // Special behavior for metric "CASE" formulas
          const auxField = `${f}_dim_calc`;
          auxDimensions.add(auxField);
          metricsSet.add(auxField);
          metrics.push(auxField);
          arr.forEach(o => (o[auxField] = calcFormula(o, [], {}, formula)));
          formulas[f] = `SUM(${auxField})`;
        }
      });
    }

    if (DEBUG) {
      console.log('Array after formulas', arr);
    }
  }

  return arr;
}

export function aggregateMetricsFormulas(
  arr: any[],
  metrics: string[],
  auxDimensions: Set<string>,
  formulas?: Dictionary<string>
) {
  const metricsSet = new Set(metrics);

  const dimensionsSet = new Set<string>();
  arr.forEach(o =>
    Object.keys(o).forEach(d => {
      if (!metricsSet.has(d) && !dimensionsSet.has(d)) {
        dimensionsSet.add(d);
      }
    })
  );

  const dimensions = Array.from(dimensionsSet).filter(d => !auxDimensions.has(d));

  if (DEBUG) {
    console.log('Grouping by', dimensions);
  }

  const index: Dictionary = {};
  arr.forEach(o => {
    const key = dimensions.map(d => o[d]).join('----');
    if (!(key in index)) {
      index[key] = {
        original: {...o},
        metrics: [],
      };
      auxDimensions.forEach(d => (index[key].original[d] = null));
    }

    const oCopy = {...o};
    metricsSet.forEach(m => (oCopy[m] = Number(oCopy[m]) || null));
    index[key].metrics.push(oCopy);
  });

  const final: Dictionary[] = [];
  Object.keys(index).forEach(k => {
    const d = index[k];
    // Sum normal metrics
    const sum = sumObjects(d.metrics);
    // Sum formulas for metrics
    if (formulas) {
      Object.entries(formulas).forEach(([field, formula]) => {
        if (metricsSet.has(field)) {
          sum[field] = calcFormula(d.original, d.metrics, sum, formula);
        }
      });

      // When formulas depend on each other, calculate repeatedly by the *sum* object until convergence.
      // This loop can be alleviated if we calculate the dependency tree between formulas
      for (let retry = 0; retry < Object.keys(formulas).length - 1; retry++) {
        Object.entries(formulas).forEach(([field, formula]) => {
          if (metricsSet.has(field) && !formula.includes('COUNT')) {
            sum[field] = calcFormula(d.original, [sum], sum, formula);
          }
        });
      }
    }

    Object.keys(sum)
      .filter(c => typeof sum[c] === 'number' && !isNaN(sum[c]))
      .forEach(c => (sum[c] = Number(sum[c].toFixed(5))));
    const out = {...d.original};
    metricsSet.forEach(m => (out[m] = sum[m]));
    final.push(out);
  });

  return final;
}

export function sumObjectsMetrics(
  arr: any[],
  metrics: string[],
  auxDimensions: Set<string>,
  formulas?: Dictionary<string>
) {
  const dimensionsArr = calcDimensionsFormulas(arr, metrics, auxDimensions, formulas);
  return aggregateMetricsFormulas(dimensionsArr, metrics, auxDimensions, formulas);
}
