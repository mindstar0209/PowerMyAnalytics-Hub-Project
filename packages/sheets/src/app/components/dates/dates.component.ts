import {Component, ViewChild} from '@angular/core';
import {Select, Store} from '@ngxs/store';
import {Observable} from 'rxjs';
import {DatesService, PredefinedRange} from '../../services/dates.service';
import {SetActiveTab, SetDateRangeAction} from '../../store/report/report.actions';
import {TemplateStateModel} from '../../store/template/template.state';
import {SetTemplateCompletedDateRange} from '../../store/template/template.actions';
import {MatSelect} from '@angular/material/select';
import {MatDialog} from '@angular/material/dialog';

@Component({
  selector: 'app-dates',
  templateUrl: './dates.component.html',
  styleUrls: ['./dates.component.scss'],
})
export class DatesComponent {
  @Select(state => state.template) template$: Observable<any>;
  @Select(state => state.report.dateRange) dateRange$: Observable<any>;

  @ViewChild('selectDefaults') selectDefaults: MatSelect;

  startDate: Date;
  endDate: Date;
  startDisabled = true;
  endDisabled = true;

  predefinedRange: PredefinedRange;
  predefinedRangeName = 'Custom';

  isIncludeTodayVisible = false;
  isIncludeToday = false;

  // Last X periods
  islastXPeriods = false;
  lastXPeriodsName = 'days';
  lastXPeriods = '1';

  // X periods ago
  isXPeriodsAgo = false;
  xPeriodsAgoName = 'months';
  xPeriodsAgo = '1';

  template: TemplateStateModel;

  constructor(private store: Store, private dialog: MatDialog, public datesService: DatesService) {
    this.dateRange$.subscribe(dateRange => {
      if (dateRange) {
        this.startDate = dateRange.start;
        this.endDate = dateRange.end;

        this.isIncludeToday = dateRange.isIncludeToday;
        let rangeName = dateRange.predefinedRangeName;

        // Handle ranges like 'Last X periods', e.g. 'Last X days:45'
        this.islastXPeriods = false;
        if (rangeName.indexOf('Last X') > -1 && rangeName.indexOf(':') > -1) {
          const parts = rangeName.split(':');
          rangeName = parts[0];
          this.lastXPeriods = parts[1];
          this.islastXPeriods = true;

          if (rangeName.indexOf('days') > -1) {
            this.lastXPeriodsName = 'days';
          } else if (rangeName.indexOf('weeks') > -1) {
            this.lastXPeriodsName = 'weeks';
          } else if (rangeName.indexOf('months') > -1) {
            this.lastXPeriodsName = 'months';
          }
        }

        // Handle ranges like 'X periods ago', e.g. 'X months ago:2'
        this.isXPeriodsAgo = false;
        if (rangeName.indexOf('ago') > -1 && rangeName.indexOf(':') > -1) {
          const parts = rangeName.split(':');
          rangeName = parts[0];
          this.xPeriodsAgo = parts[1];
          this.isXPeriodsAgo = true;

          if (rangeName.indexOf('weeks') > -1) {
            this.xPeriodsAgoName = 'weeks';
          } else if (rangeName.indexOf('months') > -1) {
            this.xPeriodsAgoName = 'months';
          } else if (rangeName.indexOf('years') > -1) {
            this.xPeriodsAgoName = 'years';
          }
        }

        this.predefinedRangeName = rangeName;
        this.predefinedRange = datesService.ranges.find(r => r.title === rangeName);

        this.setCalendarDisabled(this.predefinedRangeName);
        this.setOptionIncludeTodayVisibility(this.predefinedRange);
      }
    });

    this.template$.subscribe(template => {
      this.template = template;
    });
  }

  selectRange(predefinedRange: PredefinedRange) {
    this.predefinedRange = predefinedRange;
    this.predefinedRangeName = predefinedRange.title;
    // console.log('Selected date range:', this.predefinedRangeName);

    // Last X periods
    this.islastXPeriods = false;
    this.lastXPeriods = '1';

    // X periods ago
    this.isXPeriodsAgo = false;
    this.xPeriodsAgo = '1';

    // Other options
    this.isIncludeToday = false;

    // Update range
    this.updateRange();
  }

  updateRange() {
    if (this.predefinedRange.title === 'Custom start to date') {
      this.endDate = new Date(this.predefinedRange.endDate);
    } else if (this.predefinedRange.title === 'Custom start to yesterday') {
      this.endDate = new Date(this.predefinedRange.endDate);
    } else if (this.predefinedRange.title === 'Last X days') {
      this.setLastXPeriods('days');
      this.lastXPeriodsName = 'days';
      this.islastXPeriods = true;
    } else if (
      this.predefinedRange.title === 'Last X weeks (Sun-Sat)' ||
      this.predefinedRange.title === 'Last X weeks (Mon-Sun)' ||
      this.predefinedRange.title === 'Last X weeks, excluding current (Sun-Sat)' ||
      this.predefinedRange.title === 'Last X weeks, excluding current (Mon-Sun)'
    ) {
      this.setLastXPeriods('weeks');
      this.lastXPeriodsName = 'weeks';
      this.islastXPeriods = true;
    } else if (
      this.predefinedRange.title === 'X weeks ago (Sun-Sat)' ||
      this.predefinedRange.title === 'X weeks ago (Mon-Sun)'
    ) {
      this.setXPeriodsAgo('weeks');
      this.xPeriodsAgoName = 'weeks';
      this.isXPeriodsAgo = true;
    } else if (
      this.predefinedRange.title === 'Last X months' ||
      this.predefinedRange.title === 'Last X months, excluding current'
    ) {
      this.setLastXPeriods('months');
      this.lastXPeriodsName = 'months';
      this.islastXPeriods = true;
    } else if (this.predefinedRange.title === 'X months ago') {
      this.setXPeriodsAgo('months');
      this.xPeriodsAgoName = 'months';
      this.isXPeriodsAgo = true;
    } else if (this.predefinedRange.title === 'This month to yesterday (X years ago)') {
      this.setXPeriodsAgo('years');
      this.xPeriodsAgoName = 'years';
      this.isXPeriodsAgo = true;
    } else if (this.predefinedRange.title === 'This month to date (X years ago)') {
      this.setXPeriodsAgo('years');
      this.xPeriodsAgoName = 'years';
      this.isXPeriodsAgo = true;
    } else if (this.predefinedRange.title !== 'Custom') {
      this.startDate = new Date(this.predefinedRange.startDate);
      this.endDate = new Date(this.predefinedRange.endDate);
    }

    // Disable calendar controls
    this.setCalendarDisabled(this.predefinedRangeName);

    // Set whether to show option 'Include Today'
    this.setOptionIncludeTodayVisibility(this.predefinedRange);

    // Handle option 'Include Today'
    if (this.isIncludeTodayVisible && !this.isIncludeToday) {
      // Adjust end date
      this.endDate.setDate(this.endDate.getDate() - 1);

      // Also adjust start date unless the start date should be fixed
      if (
        this.predefinedRange.title !== 'Custom start to date' &&
        this.predefinedRange.title !== 'This month to date' &&
        this.predefinedRange.title !== 'This year to date' &&
        this.predefinedRange.title !== 'Last 13 months' &&
        this.predefinedRangeName.indexOf('Last X months') === -1
      ) {
        this.startDate.setDate(this.startDate.getDate() - 1);
      }
    }
  }

  setOptionIncludeTodayVisibility(predefinedRange: PredefinedRange) {
    // Set whether to show option 'Include Today'
    this.isIncludeTodayVisible = true;

    if (
      ['Custom', 'Today', 'Last month', 'This month to date'].indexOf(predefinedRange.title) !== -1 ||
      predefinedRange.title.toLowerCase().indexOf('yesterday') !== -1 ||
      predefinedRange.title.toLowerCase().indexOf('this week') !== -1 || // Weeks is complicated
      predefinedRange.title.toLowerCase().indexOf('last week') !== -1 || // Weeks is complicated
      predefinedRange.title.toLowerCase().indexOf('last x weeks') !== -1 || // Weeks is complicated
      predefinedRange.title.toLowerCase().indexOf('ago') !== -1 ||
      predefinedRange.title.toLowerCase().indexOf('excluding') !== -1
    ) {
      this.isIncludeTodayVisible = false;
    }
  }

  setCalendarDisabled(predefinedRangeName: string) {
    // The input element on the date-pickers should be disabled to prevent users from typing dates
    // Also disable the mat-datepicker-toggle control depending on the selection of pre-defined range
    // [disabled]="startDisabled" (using boolean values or string values 'true' or 'false')

    this.startDisabled = true;
    this.endDisabled = true;

    if (predefinedRangeName === 'Custom start to date' || predefinedRangeName === 'Custom start to yesterday') {
      this.startDisabled = false;
    } else if (predefinedRangeName === 'Custom') {
      this.startDisabled = false;
      this.endDisabled = false;
    }
  }

  setIsIncludeToday(isChecked: boolean) {
    this.isIncludeToday = isChecked;
    this.updateRange();
  }

  setLastXPeriods(period: string) {
    const periods = Number(this.lastXPeriods);
    const isExcludeCurrent = this.predefinedRangeName.indexOf('excluding') > -1;
    // console.log('setLastXPeriods', period, periods, this.isIncludeToday, isExcludeCurrent);
    let range;

    switch (period) {
      case 'days':
        range = this.datesService.getLastDays(periods);
        break;

      case 'weeks':
        const isSunSat = this.predefinedRangeName.indexOf('Sun-Sat') > -1;
        range = this.datesService.getLastWeeks(periods, isSunSat, isExcludeCurrent);
        break;

      case 'months':
        range = this.datesService.getLastMonths(periods, isExcludeCurrent);
        break;
    }

    this.startDate = new Date(range.startDate);
    this.endDate = new Date(range.endDate);
  }

  setXPeriodsAgo(period: string) {
    // console.log('setXPeriodsAgo', period);
    const periods = Number(this.xPeriodsAgo);
    let range;

    switch (period) {
      case 'weeks':
        const isSunSat = this.predefinedRangeName.indexOf('Sun-Sat') > -1;
        range = this.datesService.getXWeeksAgo(periods, isSunSat);
        break;

      case 'months':
        range = this.datesService.getXMonthsAgo(periods);
        break;

      case 'years':
        const isYesterday = this.predefinedRangeName.indexOf('yesterday') > -1;
        range = this.datesService.getXYearsAgo(periods, isYesterday);
        break;
    }

    this.startDate = new Date(range.startDate);
    this.endDate = new Date(range.endDate);
  }

  isRangeXDays() {
    if (this.predefinedRangeName.indexOf('X days') > -1) {
      return true;
    }
    return false;
  }

  isRangeXWeeks() {
    if (this.predefinedRangeName.indexOf('X weeks') > -1) {
      return true;
    }
    return false;
  }

  isRangeXMonths() {
    if (this.predefinedRangeName.indexOf('X months') > -1) {
      return true;
    }
    return false;
  }

  isValidXPeriods() {
    if (!this.predefinedRange) {
      return true;
    }

    let periodsCountString = '1';
    let periodsCount = 1;
    let periodName = 'months';

    if (this.predefinedRange.title.indexOf('Last X') > -1) {
      periodsCountString = this.lastXPeriods;
      periodName = this.lastXPeriodsName;
    } else if (this.predefinedRange.title.indexOf('ago') > -1) {
      periodsCountString = this.xPeriodsAgo;
      periodName = this.xPeriodsAgoName;
    }

    if (this.predefinedRange.title.indexOf('Last X') > -1 || this.predefinedRange.title.indexOf('ago') > -1) {
      if (isNaN(Number(periodsCountString))) {
        return false;
      }

      periodsCount = Number(periodsCountString);
      if (periodsCount < 1) {
        return false;
      }

      // Enforce range of period values, allowing about 2 years maximum

      switch (periodName) {
        case 'days':
          if (periodsCount > 730) {
            return false;
          }
          break;

        case 'weeks':
          if (periodsCount > 104) {
            return false;
          }
          break;

        case 'months':
          if (periodsCount > 24) {
            return false;
          }
          break;
      }
    }

    return true;
  }

  isValid() {
    let valid = true;

    if (!this.startDate || !this.endDate) {
      valid = false;
    }

    if (!this.isValidXPeriods()) {
      valid = false;
    }
    if (this.startDate > this.endDate) {
      valid = false;
    }

    return valid;
  }

  setDateRange() {
    let rangeName = this.predefinedRangeName;

    if (this.predefinedRange.title.indexOf('Last X') > -1) {
      rangeName = this.predefinedRangeName + ':' + this.lastXPeriods.toString();
    } else if (this.predefinedRange.title.indexOf('ago') > -1) {
      rangeName = this.predefinedRangeName + ':' + this.xPeriodsAgo.toString();
    }

    this.store.dispatch(new SetDateRangeAction(this.startDate, this.endDate, this.isIncludeToday, rangeName));

    switch (this.template.action) {
      case 'create':
      case 'add':
        // Template create/add flow does not allow selection of fields, filters, or options, so begin creating template reports now that the date range is selected
        this.store.dispatch(new SetTemplateCompletedDateRange());
        break;
      case 'edit':
        // Template report editing may allow editing of fields
        this.store.dispatch(new SetTemplateCompletedDateRange());

        if (this.template.isAllowEditFields) {
          this.store.dispatch(new SetActiveTab('fields'));
        } else {
          this.store.dispatch(new SetActiveTab('filters'));
        }
        break;
      case 'none':
        // Next step for regular report
        this.store.dispatch(new SetActiveTab('fields'));
        break;
    }
  }
}
