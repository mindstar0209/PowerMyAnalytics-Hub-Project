import expect from 'expect';
import {aggregateMetricsFormulas, calcFormula, sumObjects, sumObjectsMetrics} from './sum-objects';

describe('Sum objects', () => {
  it('Sum object with empty first object', () => {
    const firstObject = {};
    const secondObject = {a: 5, b: 0};

    const sum = sumObjects([firstObject, secondObject]);

    expect(sum['a']).toBe(5);
    expect(sum['b']).toBe(0);
  });

  it('Sum object with empty second object', () => {
    const firstObject = {a: 5, b: 0};
    const secondObject = {};

    const sum = sumObjects([firstObject, secondObject]);

    expect(sum['a']).toBe(5);
    expect(sum['b']).toBe(0);
  });

  it('Sum two objects', () => {
    const firstObject = {a: 5, b: 0};
    const secondObject = {a: 1, b: 3};

    const sum = sumObjects([firstObject, secondObject]);

    expect(sum['a']).toBe(6);
    expect(sum['b']).toBe(3);
  });
});

describe('Sum objects by Metrics', () => {
  const objs = [
    {d1: 'some text', d2: 'nothing', m1: '1'},
    {d1: 'some text', d2: 'nothing', m2: 2},
    {d1: 'some text', d2: 'nothing', m1: 3, m2: '4'},
    {d1: 'some text', m1: 5, m2: 6},
    {d2: 'some text', m2: 7},
    {d2: 'some text', m2: 8},
  ];

  it('Sum object by metrics should equal sum', () => {
    const sums = sumObjectsMetrics(objs, ['m1', 'm2'], new Set());
    expect(sums.length).toBe(3);

    expect(sums[0]).toEqual({d1: 'some text', d2: 'nothing', m1: 4, m2: 6});
    expect(sums[1]).toEqual({d1: 'some text', m1: 5, m2: 6});
    expect(sums[2]).toEqual({d2: 'some text', m1: 0, m2: 15});
  });

  it('Sum object by metrics, ignoring aux should equal sum', () => {
    const objs = [
      {date: '2020-11-13T00:38:32.000Z', m1: 1},
      {date: '2020-11-13T14:52:55.000Z', m1: 2},
    ];

    const formulas = {date_actual: "TODATE(date, '%Y%m%d')"};
    const sums = sumObjectsMetrics(objs, ['m1'], new Set(['date']), formulas);
    expect(sums.length).toBe(1);

    expect(sums[0].date_actual).toEqual('20201113');
    expect(sums[0].m1).toEqual(3);
  });
});

describe('Calculated Formulas', () => {
  const dimensions = {
    date: '2020040113',
    age_gender: 'age.gender',
    fName: 'A',
    lName: 'B',
    nully: null,
  };

  const data: any[] = [
    {cost: 1, clicks: 1, costLong: 2, a: null},
    {cost: 0, clicks: 2, costLong: 1, a: null},
    {cost: 2, clicks: 1, costLong: 3, a: null},
  ];
  const sums = {cost: 3, clicks: 4, costLong: 6};

  it('Should Replace longer key first', () => {
    const costLong = calcFormula(dimensions, data, sums, 'costLong');
    expect(costLong).toEqual(6);
  });

  it('Should calculate sums', () => {
    const cpc = calcFormula(dimensions, data, sums, 'SUM(cost)/SUM(clicks)');
    expect(cpc).toEqual(3 / 4);
  });

  it('Should calculate sums with balanced parenthesis', () => {
    const cpc = calcFormula(dimensions, data, sums, 'SUM(cost + (cost + (cost)))');
    expect(cpc).toEqual(9);
  });

  it('Should calculate nary_max when null', () => {
    const max = calcFormula(dimensions, data, sums, 'NARY_MAX(a, 0)');
    expect(max).toEqual(0);
  });

  it('Should calculate count', () => {
    const count = calcFormula(dimensions, data, sums, 'COUNT(cost)');
    expect(count).toEqual(3);
  });

  it('Should calculate distinct count', () => {
    const countDistinct = calcFormula(dimensions, data, sums, 'COUNT_DISTINCT(clicks)');
    expect(countDistinct).toEqual(2);
  });

  it('Should calculate average', () => {
    const count = calcFormula(dimensions, data, sums, 'AVG(cost)');
    expect(count).toEqual(1);
  });

  it('Should calculate max', () => {
    const max = calcFormula(dimensions, data, sums, 'MAX(clicks)');
    expect(max).toEqual(2);
  });

  it('Should change date format', () => {
    let date = calcFormula(dimensions, data, sums, 'TODATE(date, "%Y%m%d")');
    expect(date).toEqual('20200401');
    date = calcFormula(dimensions, data, sums, "TODATE(date, '%Y%m%d')");
    expect(date).toEqual('20200401');
  });

  it('Should get regex value', () => {
    const max = calcFormula(dimensions, data, sums, "REGEXP_EXTRACT(age_gender, '\\\\.(.*)')");
    expect(max).toEqual('gender');
  });

  it('Should concatenate dimensions', () => {
    const name1 = calcFormula(dimensions, data, sums, "CONCAT(fName, CONCAT(' ', lName))");
    expect(name1).toEqual('A B');
    const name2 = calcFormula(dimensions, data, sums, "CONCAT(CONCAT(fName, ' '), lName)");
    expect(name2).toEqual('A B');
  });

  it('Should sum each datum separately', () => {
    const max = calcFormula(dimensions, data, sums, 'cost + clicks');
    expect(max).toEqual(7);
  });

  it('Should calculate recursive formulas MAX', () => {
    const max = calcFormula(dimensions, data, sums, 'MAX(cost + clicks)');
    expect(max).toEqual(3);
  });

  it('Should return value depending on true condition', () => {
    const formula = 'CASE  WHEN fName = "A" THEN clicks ELSE 2 END';
    const calc = calcFormula(dimensions, data, sums, formula);
    expect(calc).toEqual('4');
  });

  it('Should return value depending on false condition', () => {
    const formula = 'CASE  WHEN fName = "B" THEN clicks ELSE 2 END';
    const calc = calcFormula(dimensions, data, sums, formula);
    expect(calc).toEqual('2');
  });

  it('Should handle NULL in CASE formula', () => {
    const formula = 'CASE  WHEN fName = "B" THEN clicks ELSE NULL END';
    const calc = calcFormula(dimensions, data, sums, formula);
    expect(calc).toEqual('null');
  });

  it('Should handle CAST formula', () => {
    const formula = 'CAST("1" AS NUMBER)';
    const calc = calcFormula(dimensions, data, sums, formula);
    expect(calc).toEqual(1);
  });

  it('Should handle CAST formula', () => {
    const formula = 'CAST(fName AS NUMBER)';
    const calc = calcFormula(dimensions, data, sums, formula);
    expect(calc).toEqual(NaN);
  });

  it('Should handle LENGTH formula when string', () => {
    const formula = 'LENGTH(date)';
    const calc = calcFormula(dimensions, data, sums, formula);
    expect(calc).toEqual(dimensions.date.length);
  });

  it('Should handle LENGTH formula when null', () => {
    const formula = 'LENGTH(nully)';
    const calc = calcFormula(dimensions, data, sums, formula);
    expect(calc).toEqual(0);
  });

  it('Should handle CAST formula over available REGEX - regression 1494', () => {
    const formula = "CAST(REGEXP_EXTRACT(date, '(.*)') AS NUMBER)";
    const calc = calcFormula(dimensions, data, sums, formula);
    expect(calc).toEqual(2020040113);
  });

  it('Should handle CAST formula over empty REGEX - regression 1494', () => {
    const formula = "CAST(REGEXP_EXTRACT(date, '(.*?)') AS NUMBER)";
    const calc = calcFormula(dimensions, data, sums, formula);
    expect(calc).toEqual(0);
  });

  it('Should calculate case formula - regression 1374', () => {
    const formula = 'CASE  WHEN category = "ItemFees" THEN amount ELSE 0 END';
    const dimensions = {category: 'ItemFees'};
    const data = [
      {fees: 0, amount: 2.21},
      {fees: 0, amount: 4.58},
    ];
    const sums = {fees: 0, amount: 6.79};

    const calc = calcFormula(dimensions, data, sums, formula);
    expect(calc).toEqual('6.79');
  });

  it('Should calculate simple formula - regression 1381', () => {
    const formula = 'INVENTORY_COUNT*PRICE';
    const dimensions = {INVENTORY_COUNT: 3, PRICE: 2};
    const data = [dimensions];

    const calc = calcFormula(dimensions, data, dimensions, formula);
    expect(calc).toEqual(6);
  });

  it('Should calculate aggregated case formula - regression 1484', () => {
    const formulas = {fees: 'CASE  WHEN category = "ItemFees" THEN amount ELSE 0 END'};
    const data = [
      {category: 'test', amount: 5},
      {category: 'ItemFees', amount: 10},
    ];

    const calc: any = sumObjectsMetrics(data, ['fees'], new Set(['category', 'amount']), formulas);
    expect(calc[0].fees).toEqual(10);
  });

  it('Should calculate case formula with "and" operator', () => {
    const formula =
      'CASE WHEN profileType = "seller" AND campaignType = "sp" THEN attributedSales7d ELSE attributedSales14d END';
    const dimensions: any = {profileType: 'seller', campaignType: 'sp', attributedSales7d: 5, attributedSales14d: 10};

    const calc: any = calcFormula(dimensions, [dimensions], dimensions, formula, true);
    expect(calc).toEqual('5');
  });

  it('Should calculate case formula with falsy "and" operator - first condition falsy', () => {
    const formula =
      'CASE WHEN profileType = "seller" AND campaignType = "sp" THEN attributedSales7d ELSE attributedSales14d END';
    const dimensions: any = {profileType: 'vendor', campaignType: 'sp', attributedSales7d: 5, attributedSales14d: 10};

    const calc: any = calcFormula(dimensions, [dimensions], dimensions, formula, true);
    expect(calc).toEqual('10');
  });

  it('Should calculate case formula with falsy "and" operator - second condition falsy', () => {
    const formula =
      'CASE WHEN profileType = "seller" AND campaignType = "sp" THEN attributedSales7d ELSE attributedSales14d END';
    const dimensions: any = {profileType: 'seller', campaignType: 'sd', attributedSales7d: 5, attributedSales14d: 10};

    const calc: any = calcFormula(dimensions, [dimensions], dimensions, formula, true);
    expect(calc).toEqual('10');
  });

  it('Should calculate case formula with "AND" that is not an AND operator', () => {
    const formula = 'CASE WHEN objective = "BRAND_AWARENESS" THEN impressions ELSE 0 END';
    const dimensions: any = {objective: 'BRAND_AWARENESS', impressions: 5};

    const calc: any = calcFormula(dimensions, [dimensions], dimensions, formula, true);
    expect(calc).toEqual('5');
  });

  it('Should calculate aggregated sum formula - regression 1493', () => {
    const formulas = {cpc: 'SUM(cost)/SUM(clicks)'};
    const data = [
      {category: 'test', clicks: 0, cost: 1},
      {category: 'test', clicks: 10, cost: 1},
    ];

    const calc: any = sumObjectsMetrics(data, ['clicks', 'cost', 'cpc'], new Set(['category']), formulas);
    expect(calc[0].cpc).toEqual(2 / 10);
  });

  it('Should handle extremely low numbers - regression 1500', () => {
    const formula = 'SUM(t)';
    const sum = {t: 7e-15};

    const calc: any = calcFormula({}, [sum], sum, formula);
    expect(calc).toEqual(7e-15);
  });

  it('Should handle count distinct of dimensions - regression 1518', () => {
    const formula = 'COUNT_DISTINCT(t)';
    const sum = {t: 123};

    const calc: any = calcFormula(sum, [sum], {}, formula);
    expect(calc).toEqual(1);
  });

  it('Should handle count distinct of dimensions - regression 1791, 1847', () => {
    const formulas = {
      date_actual: "TODATE(date, '%Y%m%d')",
      num_of_orders: 'COUNT_DISTINCT(order_id)',
    };
    const data = [
      {date: '2021-01-01 09:31:25', order_id: 3077, amount: 54.52},
      {date: '2021-01-01 15:01:44', order_id: 3078, amount: 121.86},
    ];

    const aggregated = sumObjectsMetrics(data, ['amount', 'num_of_orders'], new Set(['date', 'order_id']), formulas);

    expect(aggregated[0].date_actual).toEqual('20210101');
    expect(aggregated[0].num_of_orders).toEqual(2);
  });

  it('Should calculate dependent formulas in order - regression 1791', () => {
    const formulas = {
      d: 'SUM(e)',
      b: 'c',
      c: 'd',
    };
    const data = [
      {a: '1', e: 1},
      {a: '1', e: 2},
      {a: '1', e: 3},
    ];

    const aggregated = sumObjectsMetrics(data, ['b', 'c', 'd', 'e'], new Set(), formulas);
    expect(aggregated[0].d).toEqual(6);
    expect(aggregated[0].c).toEqual(6);
    expect(aggregated[0].b).toEqual(6);
  });

  it('Should calculate dependent formulas in order - regression 1847', () => {
    const formulas = {
      a: 'b + c',
      b: 'd + e',
    };
    const data = [{c: 1, d: 2, e: 3}];

    const aggregated = sumObjectsMetrics(data, ['a', 'b', 'c', 'd', 'e'], new Set(), formulas);
    expect(aggregated[0].b).toEqual(5);
    expect(aggregated[0].a).toEqual(6);
  });

  it('Should calculate non-existing facebook custom field - regression 1881, 1884, 1892', () => {
    const formula = 'REGEXP_EXTRACT(custom, \'actions_offsite_conversion.custom.1354407858241955":"(.*?)"\')';

    const dimensions: any = {
      custom: '{"actions_offsite_conversion.custom.1382695908729493":"432"}',
      actions_1354407858241955: 0,
    };

    const calc: any = calcFormula(dimensions, [dimensions], dimensions, formula, true);
    expect(calc).toEqual('');
  });

  it('Should calculate existing facebook custom field - regression 1881, 1884, 1892', () => {
    const formula = 'REGEXP_EXTRACT(custom, \'actions_offsite_conversion.custom.1382695908729493":"(.*?)"\')';

    const dimensions: any = {
      custom: '{"actions_offsite_conversion.custom.1382695908729493":"432"}',
      actions_1382695908729493: 0,
    };

    const calc: any = calcFormula(dimensions, [dimensions], dimensions, formula, true);
    expect(calc).toEqual('432');
  });

  it('Should calculate linkedin URN convert to ID - regression 2777', () => {
    const formula = "REGEXP_EXTRACT(account_urn, 'urn:li:sponsoredAccount:(.*)')";

    const dimensions: any = {
      account_urn: 'urn:li:sponsoredAccount:507148816',
    };

    const calc: any = calcFormula(dimensions, [dimensions], dimensions, formula, true);
    expect(calc).toEqual('507148816');
  });

  it('Should calculate full facebook custom field - regression 1815', () => {
    const formula =
      'NARY_MAX(CAST(REGEXP_EXTRACT(custom, \'action_values_offsite_conversion.custom.1821559674522891":"(.*?)"\') AS NUMBER), 0)';

    const dimensions: any = {
      custom:
        '{"actions_offsite_conversion.custom.196031668414462":"12","actions_offsite_conversion.custom.358777394687170":"21","actions_offsite_conversion.custom.359382631462871":"6","actions_offsite_conversion.custom.741835756175673":"6"}',
    };

    const calc: any = calcFormula(dimensions, [dimensions], dimensions, formula, true);
    expect(calc).toEqual(0);
  });

  it('Should calculate full facebook action field by attributions (not regression, #1868)', () => {
    const formula =
      'NARY_MAX(CAST(REGEXP_EXTRACT(REGEXP_EXTRACT(action_values_raw, \'onsite_conversion.lead":{(.*?)}\'), CONCAT(click_attribution, \'d_click":"(.*?)"\')) AS NUMBER), 0) + NARY_MAX(CAST(REGEXP_EXTRACT(REGEXP_EXTRACT(action_values_raw, \'onsite_conversion.lead":{(.*?)}\'), CONCAT(view_attribution, \'d_view":"(.*?)"\')) AS NUMBER), 0)';
    const dimensions: any = {
      action_values_raw: '{"onsite_conversion.lead":{"1d_click":"1","7d_click":"2","1d_view":"3","7d_view":"4"}}',
      click_attribution: 1,
      view_attribution: 7,
    };

    const calc: any = calcFormula(dimensions, [dimensions], dimensions, formula, true);
    expect(calc).toEqual(5);
  });

  it('Should calculate full facebook action field by attributions (not regression, #1868)', () => {
    const formula =
      'NARY_MAX(CAST(REGEXP_EXTRACT(REGEXP_EXTRACT(action_values_raw, \'onsite_conversion.lead":{(.*?)}\'), CONCAT(click_attribution, \'d_click":"(.*?)"\')) AS NUMBER), 0) + NARY_MAX(CAST(REGEXP_EXTRACT(REGEXP_EXTRACT(action_values_raw, \'onsite_conversion.lead":{(.*?)}\'), CONCAT(view_attribution, \'d_view":"(.*?)"\')) AS NUMBER), 0)';
    const dimensions: any = {
      action_values_raw: '{"onsite_conversion.lead":{"1d_click":"1","7d_click":"2","1d_view":"3","7d_view":"4"}}',
      click_attribution: 1,
      view_attribution: 7,
    };

    const calc: any = calcFormula(dimensions, [dimensions], dimensions, formula, true);
    expect(calc).toEqual(5);
  });

  it('Should calculate quarter from a date', () => {
    const formula = 'QUARTER(date)';
    const dimensions: any = {date: '19910427'};

    const calc: any = calcFormula(dimensions, [dimensions], dimensions, formula, true);
    expect(calc).toEqual(2);
  });

  it('Should calculate week from a date', () => {
    const formula = 'WEEK(date)';
    const dimensions: any = {date: '19910427'};

    const calc: any = calcFormula(dimensions, [dimensions], dimensions, formula, true);
    expect(calc).toEqual(17);
  });

  it('Should calculate week day from a date', () => {
    const formula = 'WEEKDAY(date)';
    const dimensions: any = {date: '19910427'};

    const calc: any = calcFormula(dimensions, [dimensions], dimensions, formula, true);
    expect(calc).toEqual(6);
  });

  it('Should calculate year week from a date (#2325)', () => {
    const formula = 'YEARWEEK(date)';
    const dimensions: any = {date: '20210101'};

    const calc: any = calcFormula(dimensions, [dimensions], dimensions, formula, true);
    expect(calc).toEqual(202053);
  });

  it('Should calculate year week from a date (#2513)', () => {
    const formula = 'YEARWEEK(date)';
    const dimensions: any = {date: '20211227'};

    const calc: any = calcFormula(dimensions, [dimensions], dimensions, formula, true);
    expect(calc).toEqual(202152);
  });

  it('Should calculate a single digit week from a date', () => {
    const formula = 'WEEK(date)';
    const dimensions: any = {date: '20210108'};

    const calc: any = calcFormula(dimensions, [dimensions], dimensions, formula, true);
    expect(calc).toEqual(1);
  });

  it('Should calculate year quarter from a date', () => {
    const formula = 'CONCAT(REGEXP_EXTRACT(year, "^(.{4})"),quarter)';
    const dimensions: any = {year: '2021', quarter: '2'};

    const calc: any = calcFormula(dimensions, [dimensions], dimensions, formula, true);
    expect(calc).toEqual('20212');
  });

  it('Should calculate year week from a date', () => {
    const formula = 'YEARWEEK(date)';
    const dimensions: any = {date: '20210325'};

    const calc: any = calcFormula(dimensions, [dimensions], dimensions, formula, false);
    expect(calc).toEqual(202112);
  });

  it('Should calculate year week from a date zero pad', () => {
    const formula = 'YEARWEEK(date)';
    const dimensions: any = {date: '20210109'};

    const calc: any = calcFormula(dimensions, [dimensions], dimensions, formula, false);
    expect(calc).toEqual(202101);
  });

  it('Should calculate date types from a date - regression 1818', () => {
    const formulas = {
      year: 'TODATE(date, "%Y")',
      year_week:
        'CONCAT(REGEXP_EXTRACT(year, "^(.{4})"),CASE WHEN LENGTH(week) > 1 THEN CAST(week AS TEXT) ELSE CONCAT(0,week) END)',
      week: 'WEEK(date)',
    };
    const data = [
      {date: '19910427', month: '199104', clicks: 5},
      {date: '19910427', month: '199104', clicks: 20},
    ];

    const aggregated = sumObjectsMetrics(data, ['clicks'], new Set(['date', 'month']), formulas);

    expect(aggregated[0].week).toEqual(17);
    expect(aggregated[0].year).toEqual('1991');
    expect(aggregated[0].year_week).toEqual('199117');
    expect(aggregated[0].clicks).toEqual(25);
  });

  it('Should handle count distinct of dimensions - regression 1972', () => {
    const formulas = {num_of_customers: 'COUNT_DISTINCT(customer_id)'};
    const data = [
      {date: '2021-01-01', customer_id: 'a'},
      {date: '2021-01-01', customer_id: 'b'},
      {date: '2021-01-01', customer_id: 'c'},
    ];

    const aggregated = sumObjectsMetrics(data, ['num_of_customers'], new Set(['customer_id']), formulas);

    expect(aggregated[0].num_of_customers).toEqual(3);
  });

  it('Should not count empty in count distinct - regression 1972', () => {
    const formulas = {num_of_customers: 'COUNT_DISTINCT(customer_id)'};
    const data = [
      {date: '2021-01-01', customer_id: 'a'},
      {date: '2021-01-01', customer_id: 'b'},
      {date: '2021-01-01', customer_id: ''},
    ];

    const aggregated = sumObjectsMetrics(data, ['num_of_customers'], new Set(['customer_id']), formulas);

    expect(aggregated[0].num_of_customers).toEqual(2);
  });

  it('Should calculate concat with multiple values', () => {
    const formula =
      'CONCAT("https://business.facebook.com/adsmanager/manage/adsets?act=", account_id, "&selected_campaign_ids=", campaign_id)';
    const dimensions: any = {account_id: '123', campaign_id: '456'};

    const calc: any = calcFormula(dimensions, [dimensions], dimensions, formula, true);
    expect(calc).toEqual('https://business.facebook.com/adsmanager/manage/adsets?act=123&selected_campaign_ids=456');
  });

  it('Should calculate date hour', () => {
    const formula = `HOUR(date)`;
    const dimensions: any = {date: '2020-11-13T14:52:55.000Z'};

    const calc: any = calcFormula(dimensions, [dimensions], dimensions, formula);
    expect(calc).toEqual(14);
  });

  it('Should calculate date time diff', () => {
    const formula = `DATETIME_DIFF(CURRENT_DATETIME(), createDate, HOUR())`;
    const dimensions: any = {createDate: new Date(new Date().getTime() - 80 * 3600000)};

    const calc: any = calcFormula(dimensions, [dimensions], dimensions, formula);
    expect(calc).toEqual(80);
  });
});

describe('Aggregate Metrics Formulas', () => {
  it('Should return sum for actions_custom_total - regression #3961', () => {
    const array = [
      {actions_custom_total_act_2050373565062583: 5, actions_custom_total: null},
      {actions_custom_total_act_2050373565062583: 4, actions_custom_total: null},
    ];
    const metrics = ['actions_custom_total_act_2050373565062583', 'actions_custom_total'];
    const auxDimensions = new Set(metrics);
    const formula = {actions_custom_total: 'SUM(actions_custom_total_act_2050373565062583)'};
    const aggregatedMetrics = aggregateMetricsFormulas(array, metrics, auxDimensions, formula);
    expect(aggregatedMetrics[0].actions_custom_total).toBe(9);
  });

  it('Should return sum of all actions_custom_total_act_* for actions_custom_total', () => {
    const array = [
      {
        actions_custom_total_act_2050373565062583: 5,
        actions_custom_total_act_2050373565062584: 3,
        actions_custom_total: null,
      },
      {
        actions_custom_total_act_2050373565062583: 4,
        actions_custom_total_act_2050373565062584: 1,
        actions_custom_total: null,
      },
    ];
    const metrics = [
      'actions_custom_total_act_2050373565062583',
      'actions_custom_total_act_2050373565062584',
      'actions_custom_total',
    ];
    const auxDimensions = new Set(metrics);
    const formula = {
      actions_custom_total:
        'SUM(actions_custom_total_act_2050373565062583 + actions_custom_total_act_2050373565062584)',
    };
    const aggregatedMetrics = aggregateMetricsFormulas(array, metrics, auxDimensions, formula);
    expect(aggregatedMetrics[0].actions_custom_total).toBe(13);
  });
});
