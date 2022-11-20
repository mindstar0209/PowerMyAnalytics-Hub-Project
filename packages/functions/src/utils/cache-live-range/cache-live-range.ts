export type DateRange = {start: Date; end: Date};

export function cacheLiveRange(cachedRange: DateRange, requestRange: DateRange): DateRange[][] {
  console.log(cachedRange, requestRange);

  if (!cachedRange.start || !cachedRange.end) {
    return [[], [{...requestRange}]];
  }

  const beforeCacheStart = new Date(cachedRange.start);
  beforeCacheStart.setDate(beforeCacheStart.getDate() - 1);

  const afterCacheEnd = new Date(cachedRange.end);
  afterCacheEnd.setDate(afterCacheEnd.getDate() + 1);

  const endAfterStart = ({start, end}: DateRange) => end >= start;

  if (cachedRange.start <= requestRange.start) {
    if (cachedRange.end >= requestRange.end) {
      return [[{...requestRange}], []];
    } else {
      if (requestRange.start > cachedRange.end) {
        return [[], [{...requestRange}].filter(endAfterStart)];
      } else {
        return [
          [{start: requestRange.start, end: cachedRange.end}],
          [{start: afterCacheEnd, end: requestRange.end}].filter(endAfterStart),
        ];
      }
    }
  } else {
    if (cachedRange.end >= requestRange.end) {
      if (cachedRange.start > requestRange.end) {
        return [[], [{...requestRange}]];
      } else {
        return [
          [{start: cachedRange.start, end: requestRange.end}],
          [
            {
              start: requestRange.start,
              end: beforeCacheStart,
            },
          ].filter(endAfterStart),
        ];
      }
    } else {
      return [
        [{...cachedRange}],
        [
          {start: requestRange.start, end: beforeCacheStart},
          {start: afterCacheEnd, end: requestRange.end},
        ].filter(endAfterStart),
      ];
    }
  }
}

export function timeSplits(
  data: DateRange,
  request: DateRange,
  isTimeTravel: boolean,
  forceLive: boolean,
  forceCache: boolean
): DateRange[][] {
  const onlyCache = [[{start: request.start, end: request.end}], []];
  const onlyLive = [[], [{start: request.start, end: request.end}]];

  if (forceCache) {
    console.info('Forced Cache');
    return onlyCache;
  }

  if (forceLive) {
    console.info('Forced Live');
    return onlyLive;
  }

  if (isTimeTravel) {
    console.info('Forced Cache by Time Travel');
    return onlyCache;
  }

  return cacheLiveRange(data, request);
}
