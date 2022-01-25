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
  styleUrls: ['./dates.component.scss']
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
  isIncludeToday = false; // Default is false
  islastXPeriods = false;
  lastXPeriodsName = 'days';
  lastXPeriods = '1';

  template: TemplateStateModel;

  constructor(private store: Store, private dialog: MatDialog, public datesService: DatesService) {
    this.dateRange$.subscribe(dateRange => {
      if (dateRange) {
        this.startDate = dateRange.start;
        this.endDate = dateRange.end;

        this.isIncludeToday = dateRange.isIncludeToday;
        let rangeName = dateRange.predefinedRangeName;

        // Handle ranges like 'Last X periods'  For example: 'Last X days:45'
        this.islastXPeriods = false;
        if (rangeName.indexOf(':') > -1) {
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
    this.islastXPeriods = false;
    this.lastXPeriods = '1';
    // console.log('Selected date range:', this.predefinedRangeName);

    // Update dates
    if (predefinedRange.title === 'Custom start to date') {
      this.endDate = new Date(predefinedRange.endDate);
    } else if (predefinedRange.title === 'Custom start to yesterday') {
      this.endDate = new Date(predefinedRange.endDate);
    } else if (predefinedRange.title === 'Last X days') {
      this.setLastXPeriods('days');
      this.lastXPeriodsName = 'days';
      this.islastXPeriods = true;
    } else if (predefinedRange.title === 'Last X weeks (Sun-Sat)') {
      this.setLastXPeriods('weeks', true);
      this.lastXPeriodsName = 'weeks';
      this.islastXPeriods = true;
    } else if (predefinedRange.title === 'Last X weeks (Mon-Sun)') {
      this.setLastXPeriods('weeks', false);
      this.lastXPeriodsName = 'weeks';
      this.islastXPeriods = true;
    } else if (predefinedRange.title === 'Last X months') {
      this.setLastXPeriods('months');
      this.lastXPeriodsName = 'months';
      this.islastXPeriods = true;
    } else if (predefinedRange.title !== 'Custom') {
      this.startDate = new Date(predefinedRange.startDate);
      this.endDate = new Date(predefinedRange.endDate);
    }

    // Disable calendar controls
    this.setCalendarDisabled(this.predefinedRangeName);

    // Set whether to show option 'Include Today'
    this.setOptionIncludeTodayVisibility(predefinedRange);

    // Handle option 'Include Today'
    if (this.isIncludeTodayVisible && !this.isIncludeToday) {
      this.endDate.setDate(this.endDate.getDate() - 1);

      // Also adjust start date unless the start date should be fixed
      if (predefinedRange.title !== 'Custom start to date' &&
        predefinedRange.title !== 'This month to date' &&
        predefinedRange.title !== 'This year to date') {
        this.startDate.setDate(this.startDate.getDate() - 1);
      }
    }
  }

  setOptionIncludeTodayVisibility(predefinedRange: PredefinedRange) {
    // Set whether to show option 'Include Today'
    this.isIncludeTodayVisible = true;

    if (['Custom', 'Today', 'Last month'].indexOf(predefinedRange.title) !== -1 ||
      predefinedRange.title.toLowerCase().indexOf('yesterday') !== -1 ||
      predefinedRange.title.toLowerCase().indexOf('this week') !== -1 || // Weeks is complicated
      predefinedRange.title.toLowerCase().indexOf('last week') !== -1 || // Weeks is complicated
      predefinedRange.title.toLowerCase().indexOf('last x weeks') !== -1) { // Weeks is complicated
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
    this.selectRange(this.predefinedRange);
  }

  setLastXPeriods(period: string, isSunSat: boolean = true) {
    // console.log('setLastXPeriods', period, isSunSat);
    const periods = Number(this.lastXPeriods);
    let range;

    switch (period) {
      case 'days':
        range = this.datesService.getLastDays(periods, this.isIncludeToday);
        break;

      case 'weeks':
        range = this.datesService.getLastWeeks(periods, isSunSat, this.isIncludeToday);
        break;

      case 'months':
        range = this.datesService.getLastMonths(periods, this.isIncludeToday);
        break;
    }

    this.startDate = new Date(range.startDate);
    this.endDate = new Date(range.endDate);
  }

  isValidLastXPeriods() {
    if (!this.predefinedRange) {
      return true;
    }

    if (this.predefinedRange.title.indexOf('Last X') > -1) {
      if (isNaN(Number(this.lastXPeriods))) {
        return false;
      }

      const periods = Number(this.lastXPeriods);
      if (periods < 1) {
        return false;
      }

      // Enforce range of period values, allowing about 2 years maximum

      switch (this.predefinedRange.title) {
        case 'Last X days':
          if (periods > 730) {
            return false;
          }
          break;

        case 'Last X weeks (Sun-Sat)':
        case 'Last X weeks (Mon-Sun)':
          if (periods > 104) {
            return false;
          }
          break;

        case 'Last X months':
          if (periods > 24) {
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

    if (!this.isValidLastXPeriods()) {
      valid = false;
    }

    return valid;
  }

  setDateRange() {
    let rangeName = this.predefinedRangeName;

    if (this.predefinedRange.title.indexOf('Last X') > -1) {
      rangeName = this.predefinedRangeName + ':' + this.lastXPeriods.toString();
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
