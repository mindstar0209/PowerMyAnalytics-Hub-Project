export const schedulePeriods = [
  {name: 'Monthly', id: 'month', disabled: false},
  {name: 'Weekly', id: 'week', disabled: false},
  {name: 'Daily', id: 'day', disabled: false},
  {name: 'Hourly', id: 'hour', disabled: false},
];

export const scheduleWeekDays = [
  {name: 'Sunday', id: '0'},
  {name: 'Monday', id: '1'},
  {name: 'Tuesday', id: '2'},
  {name: 'Wednesday', id: '3'},
  {name: 'Thursday', id: '4'},
  {name: 'Friday', id: '5'},
  {name: 'Saturday', id: '6'},
];

export const scheduleMonthDays = [
  {name: '1st', id: '1'},
  {name: '2nd', id: '2'},
  {name: '3rd', id: '3'},
  {name: '4th', id: '4'},
  {name: '5th', id: '5'},
  {name: '6th', id: '6'},
  {name: '7th', id: '7'},
  {name: '8th', id: '8'},
  {name: '9th', id: '9'},
  {name: '10th', id: '10'},
  {name: '11th', id: '11'},
  {name: '12th', id: '12'},
  {name: '13th', id: '13'},
  {name: '14th', id: '14'},
  {name: '15th', id: '15'},
  {name: '16th', id: '16'},
  {name: '17th', id: '17'},
  {name: '18th', id: '18'},
  {name: '19th', id: '19'},
  {name: '20th', id: '20'},
  {name: '21st', id: '21'},
  {name: '22nd', id: '22'},
  {name: '23rd', id: '23'},
  {name: '24th', id: '24'},
  {name: '25th', id: '25'},
  {name: '26th', id: '26'},
  {name: '27th', id: '27'},
  {name: '28th', id: '28'},
  {name: '29th', id: '29'},
  {name: '30th', id: '30'},
  {name: '31st', id: '31'},
];

export const scheduleHours = [
  {name: '0:00 (midnight)', id: '0'},
  {name: '1:00', id: '1'},
  {name: '2:00', id: '2'},
  {name: '3:00', id: '3'},
  {name: '4:00', id: '4'},
  {name: '5:00', id: '5'},
  {name: '6:00', id: '6'},
  {name: '7:00', id: '7'},
  {name: '8:00', id: '8'},
  {name: '9:00', id: '9'},
  {name: '10:00', id: '10'},
  {name: '11:00', id: '11'},
  {name: '12:00', id: '12'},
  {name: '13:00 (1 PM)', id: '13'},
  {name: '14:00 (2 PM)', id: '14'},
  {name: '15:00 (3 PM)', id: '15'},
  {name: '16:00 (4 PM)', id: '16'},
  {name: '17:00 (5 PM)', id: '17'},
  {name: '18:00 (6 PM)', id: '18'},
  {name: '19:00 (7 PM)', id: '19'},
  {name: '20:00 (8 PM)', id: '20'},
  {name: '21:00 (9 PM)', id: '21'},
  {name: '22:00 (10 PM)', id: '22'},
  {name: '23:00 (11 PM)', id: '23'},
];

export interface ExportScheduleParsed {
  schedulePeriod: string;
  schedulePeriodValue: string;
  scheduleHour: string;
  scheduleFriendly: string;
}

export function parseExportSchedule(schedule: string): ExportScheduleParsed {
  // Parse cron-style schedule
  let scheduleFriendly;
  let schedulePeriod;
  let schedulePeriodValue;
  let cronHour;

  const cronPieces = schedule.split(' ');
  if (cronPieces.length === 5) {
    cronHour = cronPieces[1];
    const cronDayOfMonth = cronPieces[2];
    const cronDayOfWeek = cronPieces[4];

    if (cronDayOfWeek !== '*') {
      schedulePeriod = 'week';
      schedulePeriodValue = cronDayOfWeek;
    } else if (cronDayOfMonth !== '*') {
      schedulePeriod = 'month';
      schedulePeriodValue = cronDayOfMonth;
    } else if (cronHour !== '*') {
      schedulePeriod = 'day';
    } else {
      schedulePeriod = 'hour';
    }

    scheduleFriendly = buildExportScheduleFriendly(schedulePeriod, schedulePeriodValue, cronHour);
  }

  return {
    schedulePeriod,
    schedulePeriodValue,
    scheduleHour: cronHour,
    scheduleFriendly,
  } as ExportScheduleParsed;
}

export function buildExportScheduleFriendly(
  schedulePeriod: string,
  schedulePeriodValue: string,
  schedulePeriodHour: string
) {
  // Build friendly schedule description
  let scheduleParsed = schedulePeriods.find(r => r.id === schedulePeriod).name;

  switch (schedulePeriod) {
    case 'hour': // Hourly
      break;

    case 'month': // Monthly on the 2nd at 5pm
      scheduleParsed = scheduleParsed + ' on the ' + scheduleMonthDays.find(r => r.id === schedulePeriodValue).name;
      scheduleParsed = scheduleParsed + ' at ' + scheduleHours.find(r => r.id === schedulePeriodHour).name;
      break;

    case 'week': // Weekly every Monday at 5pm
      scheduleParsed = scheduleParsed + ' every ' + scheduleWeekDays.find(r => r.id === schedulePeriodValue).name;
      scheduleParsed = scheduleParsed + ' at ' + scheduleHours.find(r => r.id === schedulePeriodHour).name;
      break;

    case 'day': // Daily at 5pm
      scheduleParsed = scheduleParsed + ' at ' + scheduleHours.find(r => r.id === schedulePeriodHour).name;
      break;
  }

  return scheduleParsed;
}

export function buildExportSchedule(
  schedulePeriod: string,
  schedulePeriodValue: string,
  schedulePeriodHour: string
): string {
  // Build cron-style string

  const cronMinute = '0';
  const cronMonth = '*';
  let cronHour;
  let cronDayOfMonth;
  let cronDayOfWeek;

  if (schedulePeriod === 'hour') {
    // Every hour
    cronHour = '*';
    cronDayOfWeek = '*';
    cronDayOfMonth = '*';
  } else if (schedulePeriod === 'day') {
    // Every day at X hour
    cronHour = schedulePeriodHour;
    cronDayOfWeek = '*';
    cronDayOfMonth = '*';
  } else if (schedulePeriod === 'week') {
    // Every specific weekeday at X hour
    cronHour = schedulePeriodHour;
    cronDayOfWeek = schedulePeriodValue;
    cronDayOfMonth = '*';
  } else if (schedulePeriod === 'month') {
    // Monthly on the Yth day at X hour
    cronHour = schedulePeriodHour;
    cronDayOfWeek = '*';
    cronDayOfMonth = schedulePeriodValue;
  }

  const cron = cronMinute + ' ' + cronHour + ' ' + cronDayOfMonth + ' ' + cronMonth + ' ' + cronDayOfWeek;
  // console.log('Schedule input:', schedulePeriod, schedulePeriodValue, schedulePeriodHour);
  // console.log('Schedule cron:', cron);

  return cron;
}
