const moment = require('moment-timezone');

export function getTimezoneNames() {
  return moment.tz.names();
}

export function getTimezoneAbbreviation(timezoneName: string) {
  return moment.tz(timezoneName).zoneAbbr();
}

export function getDateConvertTimezone(dateString: string, timezoneStart: string, timezoneEnd: string): string {
  // Convert date string from start timezone to end timezone
  const activityDateMomentStart = moment.tz(dateString, timezoneStart);
  const activityDateMomentEnd = activityDateMomentStart.clone().tz(timezoneEnd);
  return activityDateMomentEnd.format();
}
