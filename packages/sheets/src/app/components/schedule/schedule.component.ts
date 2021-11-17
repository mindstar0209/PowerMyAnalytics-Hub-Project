import {Component, OnInit, EventEmitter, Input, Output} from '@angular/core';
import {FormControl, FormGroup, ValidationErrors, ValidatorFn, Validators} from '@angular/forms';
import {EmailConfig} from '../../services/config.types';

@Component({
  selector: 'schedule',
  templateUrl: './schedule.component.html',
  styleUrls: ['./schedule.component.scss']
})
export class ScheduleComponent implements OnInit {

  @Input() scheduleFormatted: string; // E.G. 'month=1:5' means every month on the 1st day of the month at 5am
  @Input() spreadsheetTimezoneName: string;
  @Input() emailConfig: EmailConfig;
  @Input() emailConfigSheets: string[];
  @Input() planCode: string;
  @Output() schedule = new EventEmitter<any>();

  // Refresh schedule

  refreshPeriod: string = '';
  refreshPeriodValue: string = '0';
  refreshHour: string = '0';

  // Email configuration

  form: FormGroup;
  isShowAdvanced = false;
  isEmailTest = false;

  refreshPeriods = [
    { name: 'No scheduled refresh', id: 'none', disabled: false },
    { name: 'Monthly', id: 'month', disabled: false },
    { name: 'Weekly', id: 'week', disabled: false },
    { name: 'Daily', id: 'day', disabled: false },
    { name: 'Hourly  (Agency plan only)', id: 'hour', disabled: true }
  ];

  refreshWeekDays = [
    { name: 'Sunday', id: '0' },
    { name: 'Monday', id: '1' },
    { name: 'Tuesday', id: '2' },
    { name: 'Wednesday', id: '3' },
    { name: 'Thursday', id: '4' },
    { name: 'Friday', id: '5' },
    { name: 'Saturday', id: '6' }
  ];

  refreshMonthDays = [
    { name: '1st', id: '1' },
    { name: '2nd', id: '2' },
    { name: '3rd', id: '3' },
    { name: '4th', id: '4' },
    { name: '5th', id: '5' },
    { name: '6th', id: '6' },
    { name: '7th', id: '7' },
    { name: '8th', id: '8' },
    { name: '9th', id: '9' },
    { name: '10th', id: '10' },
    { name: '11th', id: '11' },
    { name: '12th', id: '12' },
    { name: '13th', id: '13' },
    { name: '14th', id: '14' },
    { name: '15th', id: '15' },
    { name: '16th', id: '16' },
    { name: '17th', id: '17' },
    { name: '18th', id: '18' },
    { name: '19th', id: '19' },
    { name: '20th', id: '20' },
    { name: '21st', id: '21' },
    { name: '22nd', id: '22' },
    { name: '23rd', id: '23' },
    { name: '24th', id: '24' },
    { name: '25th', id: '25' },
    { name: '26th', id: '26' },
    { name: '27th', id: '27' },
    { name: '28th', id: '28' },
    { name: '29th', id: '29' },
    { name: '30th', id: '30' },
    { name: '31st', id: '31' }
  ];

  refreshHours = [
    { name: '0:00 (midnight)', id: '0' },
    { name: '1:00', id: '1' },
    { name: '2:00', id: '2' },
    { name: '3:00', id: '3' },
    { name: '4:00', id: '4' },
    { name: '5:00', id: '5' },
    { name: '6:00', id: '6' },
    { name: '7:00', id: '7' },
    { name: '8:00', id: '8' },
    { name: '9:00', id: '9' },
    { name: '10:00', id: '10' },
    { name: '11:00', id: '11' },
    { name: '12:00', id: '12' },
    { name: '13:00 (1 PM)', id: '13' },
    { name: '14:00 (2 PM)', id: '14' },
    { name: '15:00 (3 PM)', id: '15' },
    { name: '16:00 (4 PM)', id: '16' },
    { name: '17:00 (5 PM)', id: '17' },
    { name: '18:00 (6 PM)', id: '18' },
    { name: '19:00 (7 PM)', id: '19' },
    { name: '20:00 (8 PM)', id: '20' },
    { name: '21:00 (9 PM)', id: '21' },
    { name: '22:00 (10 PM)', id: '22' },
    { name: '23:00 (11 PM)', id: '23' }
  ];

  constructor() {
    this.form = new FormGroup({
      isEmailOnError: new FormControl(null),
      isEmail: new FormControl(null),
      toEmailErrorCsv: new FormControl(null, [Validators.maxLength(200)]),
      toEmailCsv: new FormControl(null, [Validators.maxLength(200)]),
      subject: new FormControl(null, [Validators.required, Validators.maxLength(100)]),
      body: new FormControl(null, [Validators.required, Validators.maxLength(500)]),
      bodyHtml: new FormControl(null, [Validators.maxLength(500)]),
      senderName: new FormControl(null, [Validators.required, Validators.maxLength(50)]),
      replyTo: new FormControl(null, [Validators.required, Validators.maxLength(50)]),
      cc: new FormControl(null, [Validators.maxLength(200)]),
      bcc: new FormControl(null, [Validators.maxLength(200)]),
      sheet: new FormControl(null, [Validators.required]),
      attachmentType: new FormControl(null, [Validators.required]),
      attachmentFilename: new FormControl(null, [Validators.maxLength(50)]),
      attachmentOptionSheetLink: new FormControl(null),
      attachmentOptionPortrait: new FormControl(null),
      attachmentOptionFitWidth: new FormControl(null),
      attachmentOptionGridLines: new FormControl(null)
    },
    { validators: this.emailValidator.bind(this) });
  }

  ngOnInit(): void {
    this.parseSchedule();
    this.form.reset(this.emailConfig);

    // Enable hourly refresh for specific billing plans

    let refreshPeriod = this.refreshPeriods.find(p => p.id === 'hour');
    refreshPeriod.disabled = this.planCode.indexOf('AGEN') === -1;
  }

  parseSchedule(): void {
      // Parse schedule: (none,month=1,week=0,day,hour):13
  
      this.refreshPeriod = 'week';
      this.refreshPeriodValue = '1';
      this.refreshHour = '7';

      //console.log('parseSchedule():', this.scheduleFormatted);
      let scheduleParts = this.scheduleFormatted.split(':');
      let recurrance = scheduleParts[0];

      if (scheduleParts.length > 1) {
        this.refreshHour = scheduleParts[1];
      }
      
      let recurranceParts = recurrance.split('=');
      this.refreshPeriod = recurranceParts[0];

      if (recurranceParts.length > 1) {
          this.refreshPeriodValue = recurranceParts[1];
      }
  }
  
  refreshSetPeriod(period: string) {
    if (period === 'none') {
      // Disable options if no schedule is set
      this.form.controls['isEmail'].setValue(false);
      this.form.controls['isEmailOnError'].setValue(false);
    }
  }

  refreshSetPeriodValue(periodValue: string) {
    //console.log('refreshSetPeriodValue:', periodValue);
  }

  refreshSetHour(hour: string) {
    //console.log('refreshSetHour:', hour);
  }
  
  emailValidator: ValidatorFn = (control: FormGroup): ValidationErrors | null => {
    const isEmail = control.get('isEmail');
    const isEmailOnError = control.get('isEmailOnError');
    const toEmailCsv = control.get('toEmailCsv');
    const toEmailErrorCsv = control.get('toEmailErrorCsv');

    if (isEmail.value && toEmailCsv.value === '') {
      return { errorRequiredEmailCsv: 'An email address is required' };
    }

    if (isEmailOnError.value && toEmailErrorCsv.value === '') {
      return { errorRequiredEmailOnErrorCsv: 'An email address is required' };
    }

    return null;
  };

  save() {
    // Schedule
    let scheduleFormattedNew = this.refreshPeriod;
    
    if (this.refreshPeriod == 'month' || this.refreshPeriod == 'week') {
      scheduleFormattedNew = scheduleFormattedNew + '=' + this.refreshPeriodValue;
    }

    scheduleFormattedNew = scheduleFormattedNew + ':' + this.refreshHour;

    // Email configuration

    const emailConfigNew = this.form.value as EmailConfig;
    
    // Save

    const settings = {
      scheduleFormatted: scheduleFormattedNew,
      emailConfig: emailConfigNew,
      isEmailTest: this.isEmailTest
    };

    this.schedule.emit(settings);
  }
}
