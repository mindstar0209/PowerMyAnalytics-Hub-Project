import {Injectable} from '@angular/core';

export interface PredefinedRange {
  title: string;
  startDate: Date;
  endDate: Date;
}

@Injectable({
  providedIn: 'root',
})
export class DatesService {
  custom: PredefinedRange; // Start and end dates are custom and won't be updated
  customStart: PredefinedRange; // Start date is custom and won't be updated, but end date is always today
  customStartToYesterday: PredefinedRange; // Start date is custom and won't be updated, but end date is always yesterday
  today: PredefinedRange;
  yesterday: PredefinedRange;
  last7days: PredefinedRange;
  last28days: PredefinedRange;
  last30days: PredefinedRange;
  lastXdays: PredefinedRange;
  thisWeekSunSat: PredefinedRange;
  thisWeekMonSun: PredefinedRange;
  lastWeekSunSat: PredefinedRange;
  lastWeekMonSun: PredefinedRange;
  lastXWeeksSunSat: PredefinedRange;
  lastXWeeksMonSun: PredefinedRange;
  lastXWeeksExcludeCurrentSunSat: PredefinedRange;
  lastXWeeksExcludeCurrentMonSun: PredefinedRange;
  xWeeksAgoSunSat: PredefinedRange;
  xWeeksAgoSMonSun: PredefinedRange;
  thisMonthToDate: PredefinedRange;
  thisMonthToYesterdayXYearsAgo: PredefinedRange;
  thisMonthToDateXYearsAgo: PredefinedRange;
  thisMonthToYesterday: PredefinedRange;
  lastMonth: PredefinedRange;
  last13months: PredefinedRange;
  lastXmonths: PredefinedRange;
  lastXmonthsExcludeCurrent: PredefinedRange;
  xMonthsAgo: PredefinedRange;
  thisYearToDate: PredefinedRange;

  ranges: PredefinedRange[];

  constructor() {
    this.custom = {title: 'Custom', startDate: new Date(), endDate: new Date()};
    this.customStart = {title: 'Custom start to date', startDate: new Date(), endDate: new Date()};
    this.customStartToYesterday = {title: 'Custom start to yesterday', startDate: new Date(), endDate: new Date()};
    this.customStartToYesterday.endDate.setDate(this.customStartToYesterday.endDate.getDate() - 1);

    this.today = {title: 'Today', startDate: new Date(), endDate: new Date()};

    this.yesterday = {title: 'Yesterday', startDate: new Date(), endDate: new Date()};
    this.yesterday.startDate.setDate(this.yesterday.startDate.getDate() - 1);
    this.yesterday.endDate = this.yesterday.startDate;

    // Days
    this.last7days = {title: 'Last 7 days', startDate: new Date(), endDate: new Date()};
    this.last7days.startDate.setDate(this.last7days.startDate.getDate() - 6);

    this.last28days = {title: 'Last 28 days', startDate: new Date(), endDate: new Date()};
    this.last28days.startDate.setDate(this.last28days.startDate.getDate() - 27);

    this.last30days = {title: 'Last 30 days', startDate: new Date(), endDate: new Date()};
    this.last30days.startDate.setDate(this.last30days.startDate.getDate() - 29);

    this.lastXdays = {title: 'Last X days', startDate: new Date(), endDate: new Date()};
    this.lastXdays.startDate.setDate(this.lastXdays.startDate.getDate() - 0);

    // Weeks
    const prevMonday = new Date();
    prevMonday.setDate(prevMonday.getDate() - ((prevMonday.getDay() + 6) % 7));

    this.thisWeekSunSat = {
      title: 'This week (Sun-Sat)',
      startDate: new Date(prevMonday.getTime()),
      endDate: new Date(prevMonday.getTime()),
    };
    this.thisWeekSunSat.startDate.setDate(prevMonday.getDate() - 1);
    this.thisWeekSunSat.endDate.setDate(prevMonday.getDate() + 5);

    this.thisWeekMonSun = {
      title: 'This week (Mon-Sun)',
      startDate: new Date(prevMonday.getTime()),
      endDate: new Date(prevMonday.getTime()),
    };
    this.thisWeekMonSun.startDate.setDate(prevMonday.getDate() - 0);
    this.thisWeekMonSun.endDate.setDate(prevMonday.getDate() + 6);

    this.lastWeekSunSat = {
      title: 'Last week (Sun-Sat)',
      startDate: new Date(prevMonday.getTime()),
      endDate: new Date(prevMonday.getTime()),
    };
    this.lastWeekSunSat.startDate.setDate(prevMonday.getDate() - 8);
    this.lastWeekSunSat.endDate.setDate(prevMonday.getDate() - 2);

    this.lastWeekMonSun = {
      title: 'Last week (Mon-Sun)',
      startDate: new Date(prevMonday.getTime()),
      endDate: new Date(prevMonday.getTime()),
    };
    this.lastWeekMonSun.startDate.setDate(prevMonday.getDate() - 7);
    this.lastWeekMonSun.endDate.setDate(prevMonday.getDate() - 1);

    this.lastXWeeksSunSat = {
      title: 'Last X weeks (Sun-Sat)',
      startDate: new Date(prevMonday.getTime()),
      endDate: new Date(prevMonday.getTime()),
    };
    this.lastXWeeksSunSat.startDate.setDate(prevMonday.getDate() - (8 + 7 * 1));
    this.lastXWeeksSunSat.endDate.setDate(prevMonday.getDate() - 2);

    this.lastXWeeksMonSun = {
      title: 'Last X weeks (Mon-Sun)',
      startDate: new Date(prevMonday.getTime()),
      endDate: new Date(prevMonday.getTime()),
    };
    this.lastXWeeksMonSun.startDate.setDate(prevMonday.getDate() - (7 + 7 * 1));
    this.lastXWeeksMonSun.endDate.setDate(prevMonday.getDate() - 1);

    this.lastXWeeksExcludeCurrentSunSat = {
      title: 'Last X weeks, excluding current (Sun-Sat)',
      startDate: new Date(prevMonday.getTime()),
      endDate: new Date(prevMonday.getTime()),
    };
    this.lastXWeeksExcludeCurrentSunSat.startDate.setDate(prevMonday.getDate() - (8 + 7 * 1));
    this.lastXWeeksExcludeCurrentSunSat.endDate.setDate(prevMonday.getDate() - 2);

    this.lastXWeeksExcludeCurrentMonSun = {
      title: 'Last X weeks, excluding current (Mon-Sun)',
      startDate: new Date(prevMonday.getTime()),
      endDate: new Date(prevMonday.getTime()),
    };
    this.lastXWeeksExcludeCurrentMonSun.startDate.setDate(prevMonday.getDate() - (7 + 7 * 1));
    this.lastXWeeksExcludeCurrentMonSun.endDate.setDate(prevMonday.getDate() - 1);

    this.xWeeksAgoSunSat = {
      title: 'X weeks ago (Sun-Sat)',
      startDate: new Date(prevMonday.getTime()),
      endDate: new Date(prevMonday.getTime()),
    };
    this.xWeeksAgoSunSat.startDate.setDate(prevMonday.getDate() - (8 + 7 * 1));
    this.xWeeksAgoSunSat.endDate.setDate(prevMonday.getDate() - 2);

    this.xWeeksAgoSMonSun = {
      title: 'X weeks ago (Mon-Sun)',
      startDate: new Date(prevMonday.getTime()),
      endDate: new Date(prevMonday.getTime()),
    };
    this.xWeeksAgoSMonSun.startDate.setDate(prevMonday.getDate() - (7 + 7 * 1));
    this.xWeeksAgoSMonSun.endDate.setDate(prevMonday.getDate() - 1);

    // Months
    this.thisMonthToDate = {title: 'This month to date', startDate: new Date(), endDate: new Date()};
    this.thisMonthToDate.startDate.setDate(1);

    this.thisMonthToYesterdayXYearsAgo = {
      title: 'This month to yesterday (X years ago)',
      startDate: new Date(),
      endDate: new Date(),
    };
    this.thisMonthToYesterdayXYearsAgo.startDate.setDate(1);
    this.thisMonthToYesterdayXYearsAgo.endDate.setDate(this.thisMonthToYesterdayXYearsAgo.endDate.getDate() - 1);

    this.thisMonthToDateXYearsAgo = {
      title: 'This month to date (X years ago)',
      startDate: new Date(),
      endDate: new Date(),
    };
    this.thisMonthToDateXYearsAgo.startDate.setDate(1);

    this.thisMonthToYesterday = {
      title: 'This month to yesterday',
      startDate: new Date(),
      endDate: this.yesterday.endDate,
    };
    this.thisMonthToYesterday.startDate.setDate(1);

    this.lastMonth = {title: 'Last month', startDate: new Date(), endDate: new Date()}; // Previous month
    this.lastMonth.startDate.setMonth(this.lastMonth.startDate.getMonth() - 1, 1);
    this.lastMonth.endDate.setDate(0);

    this.last13months = {title: 'Last 13 months', startDate: new Date(), endDate: new Date()};
    this.last13months.startDate.setMonth(this.last13months.startDate.getMonth() - 13, 1);

    this.lastXmonths = {title: 'Last X months', startDate: new Date(), endDate: new Date()};
    this.lastXmonths.startDate.setMonth(this.lastXmonths.startDate.getMonth() - 0, 1);

    this.lastXmonthsExcludeCurrent = {
      title: 'Last X months, excluding current',
      startDate: new Date(),
      endDate: new Date(),
    };
    this.lastXmonthsExcludeCurrent.startDate.setMonth(this.lastXmonths.startDate.getMonth() - 0, 1);

    this.xMonthsAgo = {title: 'X months ago', startDate: new Date(), endDate: new Date()};
    this.xMonthsAgo.startDate.setMonth(this.xMonthsAgo.startDate.getMonth() - 1, 1);
    this.xMonthsAgo.endDate.setDate(0);

    // Years
    this.thisYearToDate = {title: 'This year to date', startDate: new Date(), endDate: new Date()};
    this.thisYearToDate.startDate.setDate(1);
    this.thisYearToDate.startDate.setMonth(0);

    this.ranges = [
      this.custom,
      this.customStart,
      this.customStartToYesterday,
      this.today,
      this.yesterday,
      this.last7days,
      this.last28days,
      this.last30days,
      this.lastXdays,
      this.thisWeekSunSat,
      this.thisWeekMonSun,
      this.lastWeekSunSat,
      this.lastWeekMonSun,
      this.lastXWeeksSunSat,
      this.lastXWeeksMonSun,
      this.lastXWeeksExcludeCurrentSunSat,
      this.lastXWeeksExcludeCurrentMonSun,
      this.xWeeksAgoSunSat,
      this.xWeeksAgoSMonSun,
      this.thisMonthToYesterday,
      this.thisMonthToDate,
      this.thisMonthToYesterdayXYearsAgo,
      this.thisMonthToDateXYearsAgo,
      this.lastMonth,
      this.last13months,
      this.lastXmonths,
      this.lastXmonthsExcludeCurrent,
      this.xMonthsAgo,
      this.thisYearToDate,
    ];
  }

  getLastDays(days: number) {
    this.lastXdays = {title: 'Last X days', startDate: new Date(), endDate: new Date()};
    this.lastXdays.startDate.setDate(this.lastXdays.startDate.getDate() - days + 1);
    return this.lastXdays;
  }

  getLastWeeks(weeks: number, isSunSat: boolean, isExcludeCurrent: boolean) {
    const prevMonday = new Date();
    prevMonday.setDate(prevMonday.getDate() - ((prevMonday.getDay() + 6) % 7));

    if (isExcludeCurrent) {
      if (isSunSat) {
        this.lastXWeeksExcludeCurrentSunSat = {
          title: 'Last X weeks, excluding current (Sun-Sat)',
          startDate: new Date(prevMonday.getTime()),
          endDate: new Date(prevMonday.getTime()),
        };
        this.lastXWeeksExcludeCurrentSunSat.startDate.setDate(prevMonday.getDate() - (8 + 7 * (weeks - 1)));
        this.lastXWeeksExcludeCurrentSunSat.endDate.setDate(prevMonday.getDate() - (8 + 7 * (1 - 2)) - 1);
        return this.lastXWeeksExcludeCurrentSunSat;
      } else {
        this.lastXWeeksExcludeCurrentMonSun = {
          title: 'Last X weeks, excluding current (Mon-Sun)',
          startDate: new Date(prevMonday.getTime()),
          endDate: new Date(prevMonday.getTime()),
        };
        this.lastXWeeksExcludeCurrentMonSun.startDate.setDate(prevMonday.getDate() - (7 + 7 * (weeks - 1)));
        this.lastXWeeksExcludeCurrentMonSun.endDate.setDate(prevMonday.getDate() - (7 + 7 * (1 - 2)) - 1);
        return this.lastXWeeksExcludeCurrentMonSun;
      }
    } else {
      if (isSunSat) {
        this.lastXWeeksSunSat = {
          title: 'Last X weeks (Sun-Sat)',
          startDate: new Date(prevMonday.getTime()),
          endDate: new Date(prevMonday.getTime()),
        };
        this.lastXWeeksSunSat.startDate.setDate(prevMonday.getDate() - (8 + 7 * (weeks - 1)));
        this.lastXWeeksSunSat.endDate.setDate(prevMonday.getDate() - 2);
        return this.lastXWeeksSunSat;
      } else {
        this.lastXWeeksMonSun = {
          title: 'Last X weeks (Mon-Sun)',
          startDate: new Date(prevMonday.getTime()),
          endDate: new Date(prevMonday.getTime()),
        };
        this.lastXWeeksMonSun.startDate.setDate(prevMonday.getDate() - (7 + 7 * (weeks - 1)));
        this.lastXWeeksMonSun.endDate.setDate(prevMonday.getDate() - 1);
        return this.lastXWeeksMonSun;
      }
    }
  }

  getLastMonths(months: number, isExcludeCurrent: boolean) {
    if (isExcludeCurrent) {
      this.lastXmonthsExcludeCurrent = {
        title: 'Last X months, excluding current',
        startDate: new Date(),
        endDate: new Date(),
      };
      this.lastXmonthsExcludeCurrent.startDate.setMonth(this.lastXmonths.startDate.getMonth() - months + 1, 1);
      this.lastXmonthsExcludeCurrent.endDate.setDate(0);
      return this.lastXmonthsExcludeCurrent;
    } else {
      this.lastXmonths = {title: 'Last X months', startDate: new Date(), endDate: new Date()};
      this.lastXmonths.startDate.setMonth(this.lastXmonths.startDate.getMonth() - months + 1, 1);
      return this.lastXmonths;
    }
  }

  getXMonthsAgo(periods: number) {
    this.xMonthsAgo = {title: 'X months ago', startDate: new Date(), endDate: new Date()};
    this.xMonthsAgo.startDate.setMonth(this.xMonthsAgo.startDate.getMonth() - periods, 1);
    this.xMonthsAgo.endDate.setMonth(this.xMonthsAgo.endDate.getMonth() - periods + 1, 1);
    this.xMonthsAgo.endDate.setDate(0);
    return this.xMonthsAgo;
  }

  getXWeeksAgo(weeks: number, isSunSat: boolean) {
    const prevMonday = new Date();
    prevMonday.setDate(prevMonday.getDate() - ((prevMonday.getDay() + 6) % 7));

    if (isSunSat) {
      this.xWeeksAgoSunSat = {
        title: 'X weeks ago (Sun-Sat)',
        startDate: new Date(prevMonday.getTime()),
        endDate: new Date(prevMonday.getTime()),
      };
      this.xWeeksAgoSunSat.startDate.setDate(prevMonday.getDate() - (8 + 7 * (weeks - 1)));
      this.xWeeksAgoSunSat.endDate.setDate(prevMonday.getDate() - (8 + 7 * (weeks - 2)) - 1);
      return this.xWeeksAgoSunSat;
    } else {
      this.xWeeksAgoSMonSun = {
        title: 'X weeks ago (Mon-Sun)',
        startDate: new Date(prevMonday.getTime()),
        endDate: new Date(prevMonday.getTime()),
      };
      this.xWeeksAgoSMonSun.startDate.setDate(prevMonday.getDate() - (7 + 7 * (weeks - 1)));
      this.xWeeksAgoSMonSun.endDate.setDate(prevMonday.getDate() - (7 + 7 * (weeks - 2)) - 1);
      return this.xWeeksAgoSMonSun;
    }
  }

  getXYearsAgo(periods: number, isYesterday: boolean) {
    if (isYesterday) {
      this.thisMonthToYesterdayXYearsAgo = {
        title: 'This month to yesterday (X years ago)',
        startDate: new Date(),
        endDate: new Date(),
      };
      this.thisMonthToYesterdayXYearsAgo.startDate.setDate(1);
      this.thisMonthToYesterdayXYearsAgo.endDate.setDate(this.thisMonthToYesterdayXYearsAgo.endDate.getDate() - 1);
      this.thisMonthToYesterdayXYearsAgo.startDate.setFullYear(
        this.thisMonthToYesterdayXYearsAgo.startDate.getFullYear() - periods
      );
      this.thisMonthToYesterdayXYearsAgo.endDate.setFullYear(
        this.thisMonthToYesterdayXYearsAgo.endDate.getFullYear() - periods
      );
      return this.thisMonthToYesterdayXYearsAgo;
    } else {
      this.thisMonthToDateXYearsAgo = {
        title: 'This month to date (X years ago)',
        startDate: new Date(),
        endDate: new Date(),
      };
      this.thisMonthToDateXYearsAgo.startDate.setDate(1);
      this.thisMonthToDateXYearsAgo.startDate.setFullYear(
        this.thisMonthToDateXYearsAgo.startDate.getFullYear() - periods
      );
      this.thisMonthToDateXYearsAgo.endDate.setFullYear(this.thisMonthToDateXYearsAgo.endDate.getFullYear() - periods);
      return this.thisMonthToDateXYearsAgo;
    }
  }
}
