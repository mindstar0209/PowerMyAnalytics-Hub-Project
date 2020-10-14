import {Pipe, PipeTransform} from '@angular/core';
import {DocumentPipe} from '@shared/pipes/document/document.pipe';
import {SheetDocument, SheetModel} from '../../../../../shared/types/sheets';
import {UserModel, UserDocument} from '../../../../../shared/types/user';

@Pipe({
  name: 'sheets'
})
export class SheetPipe extends DocumentPipe<SheetDocument, SheetModel> implements PipeTransform {

 transform(doc: SheetDocument, docId: string, user: UserModel): SheetModel {
    const newDoc = super.transform(doc);
    newDoc.id = docId;
    
    // Parse schedule

    newDoc.refreshScheduleParsed = 'None';
    if (doc.refreshSchedule) {
      newDoc.refreshScheduleParsed = parseSchedule(doc.refreshSchedule, doc.refreshTimezone)
    }

    // Owner
    
    if (newDoc.users.findIndex(u => u == user.uid) == 0) {
      newDoc.owner = user.displayName;
    }

    return newDoc;
  }
}

function parseSchedule(refreshSchedule: string, refreshTimzone: string ): string {
  // Parse refresh schedule: [none,month=1,week=0,day,hour]:13

  let refreshPeriods = [
    { name: 'None', id: 'none', disabled: false },
    { name: 'Monthly', id: 'month', disabled: false },
    { name: 'Weekly', id: 'week', disabled: false },
    { name: 'Daily', id: 'day', disabled: false },
    { name: 'Hourly', id: 'hour', disabled: true }
  ];

  let refreshWeekDays = [
    { name: 'Sunday', id: '0' },
    { name: 'Monday', id: '1' },
    { name: 'Tuesday', id: '2' },
    { name: 'Wednesday', id: '3' },
    { name: 'Thursday', id: '4' },
    { name: 'Friday', id: '5' },
    { name: 'Saturday', id: '6' }
  ];

  let refreshMonthDays = [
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

  let refreshHours = [
    { name: '0:00 (midnight)', id: '0' },
    { name: '1:00 AM', id: '1' },
    { name: '2:00 AM', id: '2' },
    { name: '3:00 AM', id: '3' },
    { name: '4:00 AM', id: '4' },
    { name: '5:00 AM', id: '5' },
    { name: '6:00 AM', id: '6' },
    { name: '7:00 AM', id: '7' },
    { name: '8:00 AM', id: '8' },
    { name: '9:00 AM', id: '9' },
    { name: '10:00 AM', id: '10' },
    { name: '11:00 AM', id: '11' },
    { name: '12:00 PM', id: '12' },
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

  // Parse schedule

  let refreshPeriod = 'week';
  let refreshPeriodValue = '1';
  let refreshHour = '7';

  let scheduleParts = refreshSchedule.split(':');
  let recurrance = scheduleParts[0];

  if (scheduleParts.length > 1) {
    refreshHour = scheduleParts[1];
  }
  
  let recurranceParts = recurrance.split('=');
  refreshPeriod = recurranceParts[0];

  if (recurranceParts.length > 1) {
      refreshPeriodValue = recurranceParts[1];
  }

  //console.log('Refresh parsed:', recurrance, refreshPeriod, refreshPeriodValue, refreshHour);

  // Build friendly schedule string

  let scheduleParsed = refreshPeriods.find(r => r.id == refreshPeriod).name;

  switch (refreshPeriod) {
    case 'none': // No scheduled refresh
    case 'hour': // Hourly
      break;

    case 'month': // Monthly on the 2nd at 5pm
      scheduleParsed = scheduleParsed + ' on the ' + refreshMonthDays.find(r => r.id == refreshPeriodValue).name;
      scheduleParsed = scheduleParsed + ' at ' + refreshHours.find(r => r.id == refreshHour).name + ' ' + refreshTimzone;
      break;

    case 'week': // Weekly every Monday at 5pm
      scheduleParsed = scheduleParsed + ' every ' + refreshWeekDays.find(r => r.id == refreshPeriodValue).name;
      scheduleParsed = scheduleParsed + ' at ' + refreshHours.find(r => r.id == refreshHour).name + ' ' + refreshTimzone;
      break;

    case 'day': // Daily
      scheduleParsed = scheduleParsed + ' at ' + refreshHours.find(r => r.id == refreshHour).name + ' ' + refreshTimzone;
      break;
  }

  return scheduleParsed;
}