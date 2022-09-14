
const appSecret = '0d6c6d3a-1127-40b8-b180-c27294ac8f96';

interface StringHash {
    [key: string]: any;
} 
  
// Helper functions

function getSpreadsheet(spreadsheetId: string): GoogleAppsScript.Spreadsheet.Spreadsheet {
    // Get either the active spreadsheet or the spreadsheet by its ID (for scheduled refresh)

    let spreadsheet;

    if (spreadsheetId != '') {
        spreadsheet = SpreadsheetApp.openById(spreadsheetId);
    }
    else {
        spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
    }

    return spreadsheet;
}

function getSpreadsheetId() {
    return SpreadsheetApp.getActiveSpreadsheet().getId();
}

function getSpreadsheetName() {
    return SpreadsheetApp.getActiveSpreadsheet().getName();
}

function getSpreadsheetOwner() {
    // Get owner email

    var owner = SpreadsheetApp.getActiveSpreadsheet().getOwner();

    if (owner == null) {
        return 'Shared drive'; // The document is in a shared drive
    }
    else {
        return owner.getEmail();
    }
}

function getSpreadsheetEditors() {
    // Get editor emails CSV

    var editors = SpreadsheetApp.getActiveSpreadsheet().getEditors();
    let editorsCSV = '';

    editors.forEach(editor => {
        if (editorsCSV != '') { editorsCSV = editorsCSV + ','; }
        editorsCSV = editorsCSV + editor.getEmail();
    });

    return editorsCSV;
}

function getSheetNames() {
  // Get list of sheet names, excluding the PMA config sheet

  let sheets: string[] = [];

  const spreadsheet = getSpreadsheet('');
  var sheetObjects = spreadsheet.getSheets();
  sheetObjects.forEach((s: any) => {
    const name = s.getName();
    if (name !== REPORTS_SHEET && name !== 'SupermetricsQueries') {
      sheets.push(name);
    }
  });

  return sheets;
}

function getSheetById(sheetId: string, spreadsheetId: string) {
    const spreadsheet = getSpreadsheet(spreadsheetId);
    return spreadsheet.getSheets().find(s => s.getSheetId() === Number(sheetId));
}

function getGuid(): string {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        var r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}

function getGuidReportId(): string {
  return 'PMA' + getGuid().replace(/-/g, ''); // Make sure this starts with a letter !!!!
}

// Date handling

function appendLeadingZeroes(n: number): string {
    if (n <= 9){
        return "0" + n;
    }
    return n.toString();
}

function formatDate(date: string | Date) {
    // Convert date object from spreadsheet into string

    if (typeof date === 'string') {
        return date;
    }

    let day = String(date.getDate());
    day = day.length === 1 ? '0' + day : day;
    let month = String(date.getMonth() + 1);
    month = month.length === 1 ? '0' + month : month;

    const dateString = [date.getFullYear(), month, day].join('-');
    return dateString;
}

function getDateFromString(date: string) {
    // Get date from a string with format '2020-10-05' (in local time)

    const year = date.substr(0,4);
    const month = date.substr(5,2);
    const day = date.substr(8,2);

    return new Date(`${year}-${month}-${day}T00:00:00`);
}

function getDateFromStringData(dataDate: string, isUTC: boolean): Date {
    // Get date from a string used in API data (in local time or UTC time) 

    let dateString = dataDate.trim();
    if ( !isUTC) { dateString = dateString.replace('Z', ''); }

    let date;
    if (isNaN(dateString as any)) {
        // 2020-10-02T00:00:00.000Z
        date = new Date(dateString);
    } else {
        // 202010 or 20201002
        const year = dateString.substr(0, 4);
        const month = dateString.substr(4, 2);
        const day = dateString.length > 6 ? dateString.substr(6, 2) : '01';
        const hour = dateString.length > 8 ? dateString.substr(8, 2) : '00';
        date = new Date(`${year}-${month}-${day}T${hour}:00:00`);
    }

    return date;
}

function getProperDateString(dateStringOriginal: string): string {
  // Return a string like '2020-10-02T00:00:00.000' for inputs like '2020-10-02T00:00:00.000Z' or '20201002'
  // The original date string is not really UTC, so remove the 'Z'

  let dateString = dateStringOriginal.trim().replace('Z', '');

  if (isNaN(dateString as any)) {
      // 2020-10-02T00:00:00.000Z
      return dateString;
  } else {
      // 20201002
      const year = dateString.substr(0, 4);
      const month = dateString.substr(4, 2);
      const day = dateString.length > 6 ? dateString.substr(6, 2) : '01';
      const hour = dateString.length > 8 ? dateString.substr(8, 2) : '00';
      return `${year}-${month}-${day}T${hour}:00:00`;
  }
}

function getStringFromDate(date: Date): string {
    // Get string from date without converting to UTC

    return date.getFullYear() + '-' + appendLeadingZeroes(date.getMonth() + 1) + '-' + appendLeadingZeroes(date.getDate());
}

function getDateRange(predefinedRangeName: string, startCustom: Date, isIncludeToday: boolean, timezoneName: string): any {
    // Get date range for predefined range name
    let start = new Date();
    let end = new Date();
    
    let yesterday = new Date();
    yesterday.setDate(new Date().getDate() - 1);

    let prevMonday = new Date();
    prevMonday.setDate(prevMonday.getDate() - (prevMonday.getDay() + 6) % 7);

    // Adjust dates into timezone of spreadsheet before doing date math.  Note: startCustom has already been adjusted into timezone of spreadsheet
    //console.log('Sheets: ' + 'getDateRange (local):', start);
    start = adjustTimezoneMoment(start, timezoneName);
    end = adjustTimezoneMoment(end, timezoneName);
    yesterday = adjustTimezoneMoment(yesterday, timezoneName);
    prevMonday = adjustTimezoneMoment(prevMonday, timezoneName);
    //console.log('Sheets: ' + 'getDateRange (adjusted to spreadsheet):', start, timezoneName);

    if (predefinedRangeName.indexOf(':') > -1) {
      // Dynamic date ranges, e.g. 'Last X days:45' or 'X months ago:2'
      const parts = predefinedRangeName.split(':');
      const rangeName = parts[0];
      const periods = Number(parts[1]);

      switch (rangeName) {
        case 'Last X days':
          start.setDate(start.getDate() - periods + 1);
          break;

        case 'Last X weeks (Sun-Sat)':
          start = new Date(prevMonday.getTime());
          end = new Date(prevMonday.getTime());
          start.setDate(prevMonday.getDate() - (8 + 7 * (periods-1)));
          end.setDate(prevMonday.getDate() - 2);
          break;
          
        case 'Last X weeks (Mon-Sun)':
          start = new Date(prevMonday.getTime());
          end = new Date(prevMonday.getTime());
          start.setDate(prevMonday.getDate() - (7 + 7 * (periods-1)));
          end.setDate(prevMonday.getDate() - 1);
          break;

        case 'Last X weeks, excluding current (Sun-Sat)':
          start = new Date(prevMonday.getTime());
          end = new Date(prevMonday.getTime());
          start.setDate(prevMonday.getDate() - (8 + 7 * (periods-1)));
          end.setDate(prevMonday.getDate() - (8 + 7 * (1 - 2)) - 1);
          break;
          
        case 'Last X weeks, excluding current (Mon-Sun)':
          start = new Date(prevMonday.getTime());
          end = new Date(prevMonday.getTime());
          start.setDate(prevMonday.getDate() - (7 + 7 * (periods-1)));
          end.setDate(prevMonday.getDate() - (7 + 7 * (1 - 2)) - 1);
          break;

        case 'Last X months':
          start.setMonth(start.getMonth() - periods + 1, 1);
          break;

        case 'Last X months, excluding current':
          start.setMonth(start.getMonth() - periods + 1, 1);
          end.setDate(0);
          break;

        case 'X months ago':
          start.setMonth(start.getMonth() - periods, 1);
          end.setMonth(end.getMonth() - periods + 1, 1);
          end.setDate(0);
          break;

        case 'X weeks ago (Sun-Sat)':
          start = new Date(prevMonday.getTime());
          end = new Date(prevMonday.getTime());
          start.setDate(prevMonday.getDate() - (8 + 7 * (periods - 1)));
          end.setDate(prevMonday.getDate() - (8 + 7 * (periods - 2)) - 1);
          break;

        case 'X weeks ago (Mon-Sun)':
          start = new Date(prevMonday.getTime());
          end = new Date(prevMonday.getTime());
          start.setDate(prevMonday.getDate() - (7 + 7 * (periods - 1)));
          end.setDate(prevMonday.getDate() - (7 + 7 * (periods - 2)) - 1);
          break;
        
        case 'This month to yesterday (X years ago)':
          start.setDate(1);
          end = yesterday;
          start.setFullYear(start.getFullYear() - periods);
          end.setFullYear(end.getFullYear() - periods);
          break;

        case 'This month to date (X years ago)':
          start.setDate(1);
          start.setFullYear(start.getFullYear() - periods);
          end.setFullYear(end.getFullYear() - periods);
          break;
      }
    }
    else {
      switch (predefinedRangeName) {
          case 'Custom start to date':
              start = startCustom;
              break;

          case 'Custom start to yesterday':
              start = startCustom;
              end = yesterday;
              break;

          case 'Today':
              break;

          case 'Yesterday':
              start = yesterday;
              end = yesterday;
              break;

          case 'Last 7 days':
              start.setDate(start.getDate() - 6);
              break;

          case 'Last 28 days':
              start.setDate(start.getDate() - 27);
              break;

          case 'Last 30 days':
              start.setDate(start.getDate() - 29);
              break;

          case 'Last 13 months':
              start.setMonth(start.getMonth() - 13, 1);
              break;

          case 'This week (Sun-Sat)':
              start = new Date(prevMonday.getTime());
              end = new Date(prevMonday.getTime());
              start.setDate(prevMonday.getDate() - 1);
              end.setDate(prevMonday.getDate() + 5);
              break;

          case 'This week (Mon-Sun)':
              start = new Date(prevMonday.getTime());
              end = new Date(prevMonday.getTime());
              start.setDate(prevMonday.getDate() - 0);
              end.setDate(prevMonday.getDate() + 6);
              break;

          case 'Last week (Sun-Sat)':
              start = new Date(prevMonday.getTime());
              end = new Date(prevMonday.getTime());
              start.setDate(prevMonday.getDate() - 8);
              end.setDate(prevMonday.getDate() - 2);
              break;

          case 'Last week (Mon-Sun)':
              start = new Date(prevMonday.getTime());
              end = new Date(prevMonday.getTime());
              start.setDate(prevMonday.getDate() - 7);
              end.setDate(prevMonday.getDate() - 1);
              break;

          case 'Last month':
              start.setMonth(start.getMonth() - 1, 1);
              end.setDate(0);
              break;

          case 'This month to date':
              start.setDate(1);
              break;

          case 'This month to yesterday':
              start.setDate(1);
              end = yesterday;
              break;

          case 'This year to date':
              start.setDate(1);
              start.setMonth(0);
              break; 

          default: // Default to 'Last 30 days'
              start.setDate(start.getDate() - 29);
              break;
      }
    }

    // Handle option 'Include Today'
    let isIncludeTodayRelevant = true;

    if (['Custom', 'Today', 'Last month'].indexOf(predefinedRangeName) !== -1 ||
        predefinedRangeName.toLowerCase().indexOf('month to date') !== -1  ||
        predefinedRangeName.toLowerCase().indexOf('yesterday') !== -1  ||
        predefinedRangeName.toLowerCase().indexOf('this week') !== -1  || // Weeks is complicated
        predefinedRangeName.toLowerCase().indexOf('last week') !== -1  || // Weeks is complicated
        predefinedRangeName.toLowerCase().indexOf('last x weeks') !== -1 || // Weeks is complicated
        predefinedRangeName.toLowerCase().indexOf('ago') !== -1 ||
        predefinedRangeName.toLowerCase().indexOf('excluding') !== -1) {
      isIncludeTodayRelevant = false;
    }

    if (isIncludeTodayRelevant && !isIncludeToday) {
      // Adjust end date
      end.setDate(end.getDate() - 1);

      // Also adjust start date unless the start date should be fixed
      if (predefinedRangeName !== 'Custom start to date' &&
          predefinedRangeName !== 'This year to date' &&
          predefinedRangeName !== 'Last 13 months' &&
          predefinedRangeName.indexOf('Last X months') === -1) {
        start.setDate(start.getDate() - 1);
      }
    }

    //console.log('Sheets: ' + 'Range (adjusted final):', start, end);
    return {
        start: start,
        end: end
    };
}

function adjustTimezone(date: Date, timezoneName: string, isDirectionServerToSpreadsheet: boolean) {
    // OBSOLETE: Adjust dates from server timezone to spreadsheet timezone, or vice-versa

    const offsetHours = getTimezoneOffsetFromName(timezoneName); // From UTC to spreadsheet (New York)
    const offsetHoursServer = new Date().getTimezoneOffset() / 60; // From UTC to server (Israel), -3 or -2
    const offsetHoursTotal = offsetHoursServer + offsetHours; // -2 (Isreal) + (-5) (New York) = -7 (Israel to New York)
    //console.log('Sheets: ' + 'adjustTimezone:', timezoneName, offsetHours, offsetHoursServer, offsetHoursTotal);

    if (isDirectionServerToSpreadsheet) {
        date.setHours(date.getHours() + offsetHoursTotal);
    }
    else {
        date.setHours(date.getHours() - offsetHoursTotal);
    }
}

function adjustTimezoneMoment(date: Date, timezoneName: string) {
  // Return new date adjusted into timezone of spreadsheet
  const convertTime = moment.tz(date, timezoneName).format("YYYY-MM-DD HH:mm:ss");
  return new Date(convertTime);
}

const moment = MomentTimezone.moment;

function getTimezoneOffsetFromName(timezoneName: string) {
    // Get hours offset from UTC.   http://joda-time.sourceforge.net/timezones.html

    let offsets: StringHash = {};  

    offsets['Etc/GMT+12'] = '-12';
    offsets['Etc/GMT+11'] = '-11';
    offsets['Pacific/Midway'] = '-11';
    offsets['Pacific/Niue'] = '-11';
    offsets['Pacific/Pago_Pago'] = '-11';
    offsets['America/Adak'] = '-10';
    offsets['Etc/GMT+10'] = '-10';
    offsets['HST'] = '-10';
    offsets['Pacific/Fakaofo'] = '-10';
    offsets['Pacific/Honolulu'] = '-10';
    offsets['Pacific/Johnston'] = '-10';
    offsets['Pacific/Rarotonga'] = '-10';
    offsets['Pacific/Tahiti'] = '-10';
    offsets['Pacific/Marquesas'] = '-9';
    offsets['America/Anchorage'] = '-9';
    offsets['America/Juneau'] = '-9';
    offsets['America/Nome'] = '-9';
    offsets['America/Yakutat'] = '-9';
    offsets['Etc/GMT+9'] = '-9';
    offsets['Pacific/Gambier'] = '-9';
    offsets['America/Dawson'] = '-8';
    offsets['America/Los_Angeles'] = '-8';
    offsets['America/Santa_Isabel'] = '-8';
    offsets['America/Tijuana'] = '-8';
    offsets['America/Vancouver'] = '-8';
    offsets['America/Whitehorse'] = '-8';
    offsets['Etc/GMT+8'] = '-8';
    offsets['PST8PDT'] = '-8';
    offsets['Pacific/Pitcairn'] = '-8';
    offsets['America/Boise'] = '-7';
    offsets['America/Cambridge_Bay'] = '-7';
    offsets['America/Chihuahua'] = '-7';
    offsets['America/Dawson_Creek'] = '-7';
    offsets['America/Denver'] = '-7';
    offsets['America/Edmonton'] = '-7';
    offsets['America/Hermosillo'] = '-7';
    offsets['America/Inuvik'] = '-7';
    offsets['America/Mazatlan'] = '-7';
    offsets['America/Ojinaga'] = '-7';
    offsets['America/Phoenix'] = '-7';
    offsets['America/Yellowknife'] = '-7';
    offsets['Etc/GMT+7'] = '-7';
    offsets['MST'] = '-7';
    offsets['MST7MDT'] = '-7';
    offsets['America/Bahia_Banderas'] = '-6';
    offsets['America/Belize'] = '-6';
    offsets['America/Cancun'] = '-6';
    offsets['America/Chicago'] = '-6';
    offsets['America/Costa_Rica'] = '-6';
    offsets['America/El_Salvador'] = '-6';
    offsets['America/Guatemala'] = '-6';
    offsets['America/Indiana/Knox'] = '-6';
    offsets['America/Indiana/Tell_City'] = '-6';
    offsets['America/Managua'] = '-6';
    offsets['America/Matamoros'] = '-6';
    offsets['America/Menominee'] = '-6';
    offsets['America/Merida'] = '-6';
    offsets['America/Mexico_City'] = '-6';
    offsets['America/Monterrey'] = '-6';
    offsets['America/North_Dakota/Center'] = '-6';
    offsets['America/North_Dakota/New_Salem'] = '-6';
    offsets['America/Rainy_River'] = '-6';
    offsets['America/Rankin_Inlet'] = '-6';
    offsets['America/Regina'] = '-6';
    offsets['America/Swift_Current'] = '-6';
    offsets['America/Tegucigalpa'] = '-6';
    offsets['America/Winnipeg'] = '-6';
    offsets['CST6CDT'] = '-6';
    offsets['Etc/GMT+6'] = '-6';
    offsets['Pacific/Easter'] = '-6';
    offsets['Pacific/Galapagos'] = '-6';
    offsets['America/Atikokan'] = '-5';
    offsets['America/Bogota'] = '-5';
    offsets['America/Cayman'] = '-5';
    offsets['America/Detroit'] = '-5';
    offsets['America/Grand_Turk'] = '-5';
    offsets['America/Guayaquil'] = '-5';
    offsets['America/Havana'] = '-5';
    offsets['America/Indiana/Indianapolis'] = '-5';
    offsets['America/Indiana/Marengo'] = '-5';
    offsets['America/Indiana/Petersburg'] = '-5';
    offsets['America/Indiana/Vevay'] = '-5';
    offsets['America/Indiana/Vincennes'] = '-5';
    offsets['America/Indiana/Winamac'] = '-5';
    offsets['America/Iqaluit'] = '-5';
    offsets['America/Jamaica'] = '-5';
    offsets['America/Kentucky/Louisville'] = '-5';
    offsets['America/Kentucky/Monticello'] = '-5';
    offsets['America/Lima'] = '-5';
    offsets['America/Montreal'] = '-5';
    offsets['America/Nassau'] = '-5';
    offsets['America/New_York'] = '-5';
    offsets['America/Nipigon'] = '-5';
    offsets['America/Panama'] = '-5';
    offsets['America/Pangnirtung'] = '-5';
    offsets['America/Port-au-Prince'] = '-5';
    offsets['America/Resolute'] = '-5';
    offsets['America/Thunder_Bay'] = '-5';
    offsets['America/Toronto'] = '-5';
    offsets['EST'] = '-5';
    offsets['EST5EDT'] = '-5';
    offsets['Etc/GMT+5'] = '-5';
    offsets['America/Caracas'] = '-4';
    offsets['America/Anguilla'] = '-4';
    offsets['America/Antigua'] = '-4';
    offsets['America/Argentina/San_Luis'] = '-3';
    offsets['America/Aruba'] = '-4';
    offsets['America/Asuncion'] = '-4';
    offsets['America/Barbados'] = '-4';
    offsets['America/Blanc-Sablon'] = '-4';
    offsets['America/Boa_Vista'] = '-4';
    offsets['America/Campo_Grande'] = '-4';
    offsets['America/Cuiaba'] = '-4';
    offsets['America/Curacao'] = '-4';
    offsets['America/Dominica'] = '-4';
    offsets['America/Eirunepe'] = '-4';
    offsets['America/Glace_Bay'] = '-4';
    offsets['America/Goose_Bay'] = '-4';
    offsets['America/Grenada'] = '-4';
    offsets['America/Guadeloupe'] = '-4';
    offsets['America/Guyana'] = '-4';
    offsets['America/Halifax'] = '-4';
    offsets['America/La_Paz'] = '-4';
    offsets['America/Manaus'] = '-4';
    offsets['America/Martinique'] = '-4';
    offsets['America/Moncton'] = '-4';
    offsets['America/Montserrat'] = '-4';
    offsets['America/Port_of_Spain'] = '-4';
    offsets['America/Porto_Velho'] = '-4';
    offsets['America/Puerto_Rico'] = '-4';
    offsets['America/Rio_Branco'] = '-4';
    offsets['America/Santiago'] = '-4';
    offsets['America/Santo_Domingo'] = '-4';
    offsets['America/St_Kitts'] = '-4';
    offsets['America/St_Lucia'] = '-4';
    offsets['America/St_Thomas'] = '-4';
    offsets['America/St_Vincent'] = '-4';
    offsets['America/Thule'] = '-4';
    offsets['America/Tortola'] = '-4';
    offsets['Antarctica/Palmer'] = '-4';
    offsets['Atlantic/Bermuda'] = '-4';
    offsets['Atlantic/Stanley'] = '-4';
    offsets['Etc/GMT+4'] = '-4';
    offsets['America/St_Johns'] = '-3';
    offsets['America/Araguaina'] = '-3';
    offsets['America/Argentina/Buenos_Aires'] = '-3';
    offsets['America/Argentina/Catamarca'] = '-3';
    offsets['America/Argentina/Cordoba'] = '-3';
    offsets['America/Argentina/Jujuy'] = '-3';
    offsets['America/Argentina/La_Rioja'] = '-3';
    offsets['America/Argentina/Mendoza'] = '-3';
    offsets['America/Argentina/Rio_Gallegos'] = '-3';
    offsets['America/Argentina/Salta'] = '-3';
    offsets['America/Argentina/San_Juan'] = '-3';
    offsets['America/Argentina/Tucuman'] = '-3';
    offsets['America/Argentina/Ushuaia'] = '-3';
    offsets['America/Bahia'] = '-3';
    offsets['America/Belem'] = '-3';
    offsets['America/Cayenne'] = '-3';
    offsets['America/Fortaleza'] = '-3';
    offsets['America/Godthab'] = '-3';
    offsets['America/Maceio'] = '-3';
    offsets['America/Miquelon'] = '-3';
    offsets['America/Montevideo'] = '-3';
    offsets['America/Paramaribo'] = '-3';
    offsets['America/Recife'] = '-3';
    offsets['America/Santarem'] = '-3';
    offsets['America/Sao_Paulo'] = '-3';
    offsets['Antarctica/Rothera'] = '-3';
    offsets['Etc/GMT+3'] = '-3';
    offsets['America/Noronha'] = '-2';
    offsets['Atlantic/South_Georgia'] = '-2';
    offsets['Etc/GMT+2'] = '-2';
    offsets['America/Scoresbysund'] = '-1';
    offsets['Atlantic/Azores'] = '-1';
    offsets['Atlantic/Cape_Verde'] = '-1';
    offsets['Etc/GMT+1'] = '-1';
    offsets['Africa/Abidjan'] = '0';
    offsets['Africa/Accra'] = '0';
    offsets['Africa/Bamako'] = '0';
    offsets['Africa/Banjul'] = '0';
    offsets['Africa/Bissau'] = '0';
    offsets['Africa/Casablanca'] = '0';
    offsets['Africa/Conakry'] = '0';
    offsets['Africa/Dakar'] = '0';
    offsets['Africa/El_Aaiun'] = '0';
    offsets['Africa/Freetown'] = '0';
    offsets['Africa/Lome'] = '0';
    offsets['Africa/Monrovia'] = '0';
    offsets['Africa/Nouakchott'] = '0';
    offsets['Africa/Ouagadougou'] = '0';
    offsets['Africa/Sao_Tome'] = '0';
    offsets['America/Danmarkshavn'] = '0';
    offsets['Atlantic/Canary'] = '0';
    offsets['Atlantic/Faroe'] = '0';
    offsets['Atlantic/Madeira'] = '0';
    offsets['Atlantic/Reykjavik'] = '0';
    offsets['Atlantic/St_Helena'] = '0';
    offsets['Etc/GMT'] = '0';
    offsets['Etc/UCT'] = '0';
    offsets['Etc/UTC'] = '0';
    offsets['Europe/Dublin'] = '0';
    offsets['Europe/Lisbon'] = '0';
    offsets['Europe/London'] = '0';
    offsets['UTC'] = '0';
    offsets['WET'] = '0';
    offsets['Africa/Algiers'] = '1';
    offsets['Africa/Bangui'] = '1';
    offsets['Africa/Brazzaville'] = '1';
    offsets['Africa/Ceuta'] = '1';
    offsets['Africa/Douala'] = '1';
    offsets['Africa/Kinshasa'] = '1';
    offsets['Africa/Lagos'] = '1';
    offsets['Africa/Libreville'] = '1';
    offsets['Africa/Luanda'] = '1';
    offsets['Africa/Malabo'] = '1';
    offsets['Africa/Ndjamena'] = '1';
    offsets['Africa/Niamey'] = '1';
    offsets['Africa/Porto-Novo'] = '1';
    offsets['Africa/Tunis'] = '1';
    offsets['Africa/Windhoek'] = '1';
    offsets['CET'] = '1';
    offsets['Etc/GMT-1'] = '1';
    offsets['Europe/Amsterdam'] = '1';
    offsets['Europe/Andorra'] = '1';
    offsets['Europe/Belgrade'] = '1';
    offsets['Europe/Berlin'] = '1';
    offsets['Europe/Brussels'] = '1';
    offsets['Europe/Budapest'] = '1';
    offsets['Europe/Copenhagen'] = '1';
    offsets['Europe/Gibraltar'] = '1';
    offsets['Europe/Luxembourg'] = '1';
    offsets['Europe/Madrid'] = '1';
    offsets['Europe/Malta'] = '1';
    offsets['Europe/Monaco'] = '1';
    offsets['Europe/Oslo'] = '1';
    offsets['Europe/Paris'] = '1';
    offsets['Europe/Prague'] = '1';
    offsets['Europe/Rome'] = '1';
    offsets['Europe/Stockholm'] = '1';
    offsets['Europe/Tirane'] = '1';
    offsets['Europe/Vaduz'] = '1';
    offsets['Europe/Vienna'] = '1';
    offsets['Europe/Warsaw'] = '1';
    offsets['Europe/Zurich'] = '1';
    offsets['MET'] = '1';
    offsets['Africa/Blantyre'] = '2';
    offsets['Africa/Bujumbura'] = '2';
    offsets['Africa/Cairo'] = '2';
    offsets['Africa/Gaborone'] = '2';
    offsets['Africa/Harare'] = '2';
    offsets['Africa/Johannesburg'] = '2';
    offsets['Africa/Kigali'] = '2';
    offsets['Africa/Lubumbashi'] = '2';
    offsets['Africa/Lusaka'] = '2';
    offsets['Africa/Maputo'] = '2';
    offsets['Africa/Maseru'] = '2';
    offsets['Africa/Mbabane'] = '2';
    offsets['Africa/Tripoli'] = '2';
    offsets['Asia/Amman'] = '2';
    offsets['Asia/Beirut'] = '2';
    offsets['Asia/Damascus'] = '2';
    offsets['Asia/Gaza'] = '2';
    offsets['Asia/Jerusalem'] = '2';
    offsets['Asia/Nicosia'] = '2';
    offsets['EET'] = '2';
    offsets['Etc/GMT-2'] = '2';
    offsets['Europe/Athens'] = '2';
    offsets['Europe/Bucharest'] = '2';
    offsets['Europe/Chisinau'] = '2';
    offsets['Europe/Helsinki'] = '2';
    offsets['Europe/Istanbul'] = '2';
    offsets['Europe/Kaliningrad'] = '2';
    offsets['Europe/Kiev'] = '2';
    offsets['Europe/Minsk'] = '2';
    offsets['Europe/Riga'] = '2';
    offsets['Europe/Simferopol'] = '2';
    offsets['Europe/Sofia'] = '2';
    offsets['Europe/Tallinn'] = '2';
    offsets['Europe/Uzhgorod'] = '2';
    offsets['Europe/Vilnius'] = '2';
    offsets['Europe/Zaporozhye'] = '2';
    offsets['Africa/Addis_Ababa'] = '3';
    offsets['Africa/Asmara'] = '3';
    offsets['Africa/Dar_es_Salaam'] = '3';
    offsets['Africa/Djibouti'] = '3';
    offsets['Africa/Kampala'] = '3';
    offsets['Africa/Khartoum'] = '3';
    offsets['Africa/Mogadishu'] = '3';
    offsets['Africa/Nairobi'] = '3';
    offsets['Antarctica/Syowa'] = '3';
    offsets['Asia/Aden'] = '3';
    offsets['Asia/Baghdad'] = '3';
    offsets['Asia/Bahrain'] = '3';
    offsets['Asia/Kuwait'] = '3';
    offsets['Asia/Qatar'] = '3';
    offsets['Asia/Riyadh'] = '3';
    offsets['Etc/GMT-3'] = '3';
    offsets['Europe/Moscow'] = '3';
    offsets['Europe/Samara'] = '3';
    offsets['Europe/Volgograd'] = '3';
    offsets['Indian/Antananarivo'] = '3';
    offsets['Indian/Comoro'] = '3';
    offsets['Indian/Mayotte'] = '3';
    offsets['Asia/Tehran'] = '3';
    offsets['Asia/Baku'] = '4';
    offsets['Asia/Dubai'] = '4';
    offsets['Asia/Muscat'] = '4';
    offsets['Asia/Tbilisi'] = '4';
    offsets['Asia/Yerevan'] = '4';
    offsets['Etc/GMT-4'] = '4';
    offsets['Indian/Mahe'] = '4';
    offsets['Indian/Mauritius'] = '4';
    offsets['Indian/Reunion'] = '4';
    offsets['Asia/Kabul'] = '4';
    offsets['Antarctica/Mawson'] = '5';
    offsets['Asia/Aqtau'] = '5';
    offsets['Asia/Aqtobe'] = '5';
    offsets['Asia/Ashgabat'] = '5';
    offsets['Asia/Dushanbe'] = '5';
    offsets['Asia/Karachi'] = '5';
    offsets['Asia/Oral'] = '5';
    offsets['Asia/Samarkand'] = '5';
    offsets['Asia/Tashkent'] = '5';
    offsets['Asia/Yekaterinburg'] = '5';
    offsets['Etc/GMT-5'] = '5';
    offsets['Indian/Kerguelen'] = '5';
    offsets['Indian/Maldives'] = '5';
    offsets['Asia/Colombo'] = '5';
    offsets['Asia/Kolkata'] = '6';
    offsets['Asia/Calcutta'] = '6';
    offsets['Asia/Kathmandu'] = '6';
    offsets['Antarctica/Vostok'] = '6';
    offsets['Asia/Almaty'] = '6';
    offsets['Asia/Bishkek'] = '6';
    offsets['Asia/Dhaka'] = '6';
    offsets['Asia/Novokuznetsk'] = '6';
    offsets['Asia/Novosibirsk'] = '6';
    offsets['Asia/Omsk'] = '6';
    offsets['Asia/Qyzylorda'] = '6';
    offsets['Asia/Thimphu'] = '6';
    offsets['Etc/GMT-6'] = '6';
    offsets['Indian/Chagos'] = '6';
    offsets['Asia/Rangoon'] = '6';
    offsets['Indian/Cocos'] = '6';
    offsets['Antarctica/Davis'] = '7';
    offsets['Asia/Bangkok'] = '7';
    offsets['Asia/Ho_Chi_Minh'] = '7';
    offsets['Asia/Hovd'] = '7';
    offsets['Asia/Jakarta'] = '7';
    offsets['Asia/Krasnoyarsk'] = '7';
    offsets['Asia/Phnom_Penh'] = '7';
    offsets['Asia/Pontianak'] = '7';
    offsets['Asia/Vientiane'] = '7';
    offsets['Etc/GMT-7'] = '7';
    offsets['Indian/Christmas'] = '7';
    offsets['Antarctica/Casey'] = '8';
    offsets['Asia/Brunei'] = '8';
    offsets['Asia/Choibalsan'] = '8';
    offsets['Asia/Chongqing'] = '8';
    offsets['Asia/Harbin'] = '8';
    offsets['Asia/Hong_Kong'] = '8';
    offsets['Asia/Irkutsk'] = '8';
    offsets['Asia/Kashgar'] = '8';
    offsets['Asia/Kuala_Lumpur'] = '8';
    offsets['Asia/Kuching'] = '8';
    offsets['Asia/Macau'] = '8';
    offsets['Asia/Makassar'] = '8';
    offsets['Asia/Manila'] = '8';
    offsets['Asia/Shanghai'] = '8';
    offsets['Asia/Singapore'] = '8';
    offsets['Asia/Taipei'] = '8';
    offsets['Asia/Ulaanbaatar'] = '8';
    offsets['Asia/Urumqi'] = '8';
    offsets['Australia/Perth'] = '8';
    offsets['Etc/GMT-8'] = '8';
    offsets['Australia/Eucla'] = '9';
    offsets['Asia/Dili'] = '9';
    offsets['Asia/Jayapura'] = '9';
    offsets['Asia/Pyongyang'] = '9';
    offsets['Asia/Seoul'] = '9';
    offsets['Asia/Tokyo'] = '9';
    offsets['Asia/Yakutsk'] = '9';
    offsets['Etc/GMT-9'] = '9';
    offsets['Pacific/Palau'] = '9';
    offsets['Australia/Adelaide'] = '9';
    offsets['Australia/Broken_Hill'] = '9';
    offsets['Australia/Darwin'] = '9';
    offsets['Antarctica/DumontDUrville'] = '10';
    offsets['Asia/Sakhalin'] = '10';
    offsets['Asia/Vladivostok'] = '10';
    offsets['Australia/Brisbane'] = '10';
    offsets['Australia/Currie'] = '10';
    offsets['Australia/Hobart'] = '10';
    offsets['Australia/Lindeman'] = '10';
    offsets['Australia/Melbourne'] = '10';
    offsets['Australia/Sydney'] = '10';
    offsets['Etc/GMT-10'] = '10';
    offsets['Pacific/Chuuk'] = '10';
    offsets['Pacific/Guam'] = '10';
    offsets['Pacific/Port_Moresby'] = '10';
    offsets['Pacific/Saipan'] = '10';
    offsets['Australia/Lord_Howe'] = '10';
    offsets['Antarctica/Macquarie'] = '11';
    offsets['Asia/Anadyr'] = '11';
    offsets['Asia/Kamchatka'] = '11';
    offsets['Asia/Magadan'] = '11';
    offsets['Etc/GMT-11'] = '11';
    offsets['Pacific/Efate'] = '11';
    offsets['Pacific/Guadalcanal'] = '11';
    offsets['Pacific/Kosrae'] = '11';
    offsets['Pacific/Noumea'] = '11';
    offsets['Pacific/Pohnpei'] = '11';
    offsets['Pacific/Norfolk'] = '11';
    offsets['Antarctica/McMurdo'] = '12';
    offsets['Etc/GMT-12'] = '12';
    offsets['Pacific/Auckland'] = '12';
    offsets['Pacific/Fiji'] = '12';
    offsets['Pacific/Funafuti'] = '12';
    offsets['Pacific/Kwajalein'] = '12';
    offsets['Pacific/Majuro'] = '12';
    offsets['Pacific/Nauru'] = '12';
    offsets['Pacific/Tarawa'] = '12';
    offsets['Pacific/Wake'] = '12';
    offsets['Pacific/Wallis'] = '12';
    offsets['Pacific/Chatham'] = '12';
    offsets['Etc/GMT-13'] = '13';
    offsets['Pacific/Enderbury'] = '13';
    offsets['Pacific/Tongatapu'] = '13';
    offsets['Pacific/Apia'] = '13';
    offsets['Etc/GMT-14'] = '14';
    offsets['Pacific/Kiritimati'] = '14';

    if (offsets[timezoneName] == undefined) {
        return 0;
    }
    else {
      if (Number(offsets[timezoneName]) > 11) {
        return Number(offsets[timezoneName]) + 1; // Hack to fix timzones at edge
      }
      else {
        return Number(offsets[timezoneName]);
      }
    }
}

function dateIsEqual(a: Date, b: Date, timeGranularity: string): boolean {
    let aIso:string = '', bIso:string = '';

    switch (timeGranularity) {
        case 'YEAR_MONTH': aIso = a.toISOString().substr(0,7); bIso = b.toISOString().substr(0,7); break;
        case 'YEAR_MONTH_DAY': aIso = a.toISOString().substr(0,10); bIso = b.toISOString().substr(0,10); break;
        case 'YEAR_MONTH_DAY_HOUR': aIso = a.toISOString().substr(0,13); bIso = b.toISOString().substr(0,13); break;
        case 'YEAR_MONTH_DAY_MINUTE': aIso = a.toISOString().substr(0,16); bIso = b.toISOString().substr(0,16); break;
        case 'YEAR_MONTH_DAY_SECOND': aIso = a.toISOString().substr(0,19); bIso = b.toISOString().substr(0,19); break;
    }

    return aIso == bIso;
}

function dateAdvance(date: Date, timeGranularity: string): Date {
    let dateNext = new Date(date.getTime());

    switch (timeGranularity) {
        case 'YEAR_MONTH': dateNext.setMonth(dateNext.getMonth() + 1); break;
        case 'YEAR_MONTH_DAY': dateNext.setDate(dateNext.getDate() + 1); break;
        case 'YEAR_MONTH_DAY_HOUR': dateNext.setHours(dateNext.getHours() + 1); break;
        case 'YEAR_MONTH_DAY_MINUTE': dateNext.setMinutes(dateNext.getMinutes() + 1); break;
        case 'YEAR_MONTH_DAY_SECOND': dateNext.setSeconds(dateNext.getSeconds() + 1); break;
    }

    return dateNext;
}

function dateAdvanceTimezone(date: Date, timeGranularity: string, timezoneName: string): Date {
  // Advance date and then use Momment to adjust timezone to handle daylight-saving issues
  let dateNext = dateAdvance(date, timeGranularity);
  let dateString = formatDate(dateNext);
  let dateNextTimezone = moment.tz(dateString, timezoneName).toDate();
  // console.log('Sheets: ' + 'dateAdvanceTimezone:', date, dateNext, dateString, dateNextTimezone);

  if (timeGranularity === 'YEAR_MONTH_DAY' && dateIsEqual(date, dateNextTimezone, timeGranularity)) {
    // The date was not advanced. TODO: Re-write gap-filling code to avoid all of these timezone issues
    dateNext = dateAdvance(date, timeGranularity);
    dateNext = dateAdvance(dateNext, timeGranularity);
    dateString = formatDate(dateNext);
    dateNextTimezone = moment.tz(dateString, timezoneName).toDate();
  }

  return dateNextTimezone;
}

// Triggers, insatllable onEdit

function triggerDeleteOnEditAll() {
    // Delete all onEdit triggers. NOTE: This will only delete triggers the current user !

    var triggers = ScriptApp.getProjectTriggers();
    console.log('Sheets: ' + 'Triggers for project:', triggers.length);

    for (var i = 0; i < triggers.length; i++) {
        if (triggers[i].getEventType() == ScriptApp.EventType.ON_EDIT &&
            triggers[i].getHandlerFunction() == 'onEditInstallabe' &&
            triggers[i].getTriggerSource() == ScriptApp.TriggerSource.SPREADSHEETS) {

            const sourceId = triggers[i].getTriggerSourceId();
            console.log('Sheets: Trigger onEdit deleting for sheet:', sourceId);
            ScriptApp.deleteTrigger(triggers[i]);
            console.log('Sheets: Trigger onEdit deleted for sheet:', sourceId);

            Utilities.sleep(500);
        }
    }
}

function triggerDeleteOnEditForSheet() {
  // Delete onEdit triggers for specific sheet. NOTE: This will only find and delete triggers owned the current user !

  var sheetID = '1PBjlohvV1HOxyMLI_tpQktZHQtb1yhigedE9aK0XsqY';
  var triggers = ScriptApp.getProjectTriggers();

  console.log('Sheets: Trigger onEdit looing for trigger for sheet:', sheetID, triggers.length);

  for (var i = 0; i < triggers.length; i++) {
      const eventType = triggers[i].getEventType();
      const source = triggers[i].getTriggerSource();
      const sourceId = triggers[i].getTriggerSourceId();

      console.log('Sheets: Trigger onEdit info:',
        eventType == ScriptApp.EventType.ON_EDIT,
        source == ScriptApp.TriggerSource.SPREADSHEETS,
        source == ScriptApp.TriggerSource.CLOCK,
        sourceId);

      if (eventType == ScriptApp.EventType.ON_EDIT &&
          source == ScriptApp.TriggerSource.SPREADSHEETS &&
          sourceId == sheetID) {

          console.log('Sheets: Trigger onEdit deleting for sheet:', sheetID);
          ScriptApp.deleteTrigger(triggers[i]);
          console.log('Sheets: Trigger onEdit deleted for sheet:', sheetID);
      }
  }
}

function triggerCreateOnEdit() {
    // Create onEdit trigger if it does not exist for this spreadhseet

    var sheetID = SpreadsheetApp.getActiveSpreadsheet().getId();
    var triggers = ScriptApp.getProjectTriggers();
    var triggerExists = false;

    //console.log('Sheets: ' + 'triggerCreateOnEdit, project triggers count:' + triggers.length);
    
    // Find existing trigger

    for (var i = 0; i < triggers.length; i++) {
        if (triggers[i].getEventType() == ScriptApp.EventType.ON_EDIT &&
            triggers[i].getHandlerFunction() == 'onEditInstallabe' &&
            triggers[i].getTriggerSource() == ScriptApp.TriggerSource.SPREADSHEETS &&
            triggers[i].getTriggerSourceId() == sheetID) {

            triggerExists = true;
            console.log('Sheets: ' + 'onEdit trigger found, deleting:', triggers[i].getUniqueId(), sheetID);
            ScriptApp.deleteTrigger(triggers[i]);
            break;
        }
    }

    // Create trigger for this sheet. OBSOLETE: The PMA config sheet can be edited now
    /*
    if ( !triggerExists) {
        var ss = SpreadsheetApp.openById(sheetID);
        
        ScriptApp.newTrigger('onEditInstallabe')
            .forSpreadsheet(ss)
            .onEdit()
            .create();

        console.log('Sheets: ' + 'Trigger onEdit created for sheet:', sheetID);
    }
    */
}

function triggerCreateOnChange() {
  // Create onChange trigger if it does not exist for this spreadhseet

  var sheetID = SpreadsheetApp.getActiveSpreadsheet().getId();
  var triggers = ScriptApp.getProjectTriggers();
  var triggerExists = false;

  // Find existing trigger

  for (var i = 0; i < triggers.length; i++) {
      if (triggers[i].getEventType() == ScriptApp.EventType.ON_CHANGE &&
          triggers[i].getHandlerFunction() == 'onChangeInstallabe' &&
          triggers[i].getTriggerSource() == ScriptApp.TriggerSource.SPREADSHEETS &&
          triggers[i].getTriggerSourceId() == sheetID) {

          triggerExists = true;
          console.log('Sheets: ' + 'onChange trigger found, deleting:', triggers[i].getUniqueId(), sheetID);
          ScriptApp.deleteTrigger(triggers[i]);
          break;
      }
  }

  // Create trigger for this sheet if it doesn't exist
  // NOTE: Google fires an event on sheet-rename but does not include the before and after names !
  /*
  if ( !triggerExists) {
      var ss = SpreadsheetApp.openById(sheetID);
      
      ScriptApp.newTrigger('onChangeInstallabe')
          .forSpreadsheet(ss)
          .onChange()
          .create();

      console.log('Sheets: ' + 'Trigger onChange created for sheet:', sheetID);
  }
  */
}

function onEditInstallabe(e: any) {
    // When a single cell was edited on the PMA config sheet, revert to original value

    var range = e.range;

    if (e.range.getSheet().getName() == REPORTS_SHEET &&
        range.getNumRows() == 1 &&
        range.getNumColumns() == 1) {
        
        if (e.oldValue) {
            // Replace with old value except for dates (which are represented numerically internally)

            const columnLetter = e.range.getA1Notation().substr(0,1);
            console.log('Sheets: ' + 'onEditInstallabe column:', columnLetter, e.oldValue);

            if (columnLetter != 'K' && columnLetter != 'L') {
                range.setValue(e.oldValue);
            }
        }
        else {
            range.setValue('');
        }
        
        showAlert('The PMA configuration sheet shoud NOT be edited. Edit reports from the sidebar.');
    }
}

function onChangeInstallabe(e: any) {
  // When the user changes the Google Sheets file structure, for example by adding a row

  //console.log('Sheets: ' + 'onChangeInstallabe:', e, e.changeType, e.oldValue, e.newValue);
  console.log('Sheets: ' + 'onChangeInstallabe:', JSON.stringify(e.source), JSON.stringify(e));

  if (e.changeType == 'OTHER') {
  }
}

// Triggers, installable time-based

function triggerClockListForProject() {
    // List time-based triggers for the project

    var triggers = ScriptApp.getProjectTriggers();
    console.log('Sheets: ' + 'Triggers for project:', triggers.length);

    for (var i = 0; i < triggers.length; i++) {
        if (triggers[i].getEventType() == ScriptApp.EventType.CLOCK &&
            triggers[i].getTriggerSource() == ScriptApp.TriggerSource.CLOCK) {
            // Log trigger

            console.log('Sheets: ' + 'Trigger time-based ID:', triggers[i].getUniqueId());
            console.log('Sheets: ' + 'Trigger time-based source sheet ID:', triggers[i].getTriggerSourceId());
            //console.log('Sheets: ' + 'Trigger time-based event type:', triggers[i].getEventType());
            //console.log('Sheets: ' + 'Trigger time-based source:', triggers[i].getTriggerSource());
            //console.log('Sheets: ' + 'Trigger time-based function:', triggers[i].getHandlerFunction());
        }
    }
}

function triggerClockDeleteForProject() {
    // Delete time-based triggers for the entire project !

    var triggers = ScriptApp.getProjectTriggers();

    for (var i = 0; i < triggers.length; i++) {
        if (triggers[i].getEventType() == ScriptApp.EventType.CLOCK) {
            ScriptApp.deleteTrigger(triggers[i]);
        }
    }

    console.log('Sheets: ' + 'Trigger time-based, deleted for project');
}

function triggerClockListForSheet(spreadsheetId: string) {
  // List time-based triggers for the spreadsheet
  // NOTE: This won't work because getTriggerSourceId() returns null for CLOCK triggers !!!!

  var triggers = ScriptApp.getProjectTriggers();
  console.log('Sheets: ' + 'Trigger time-based list for spreadsheet:' + spreadsheetId);

  for (var i = 0; i < triggers.length && i < 100; i++) {
      let spreadsheetIdSource = triggers[i].getTriggerSourceId();

      if (triggers[i].getEventType() == ScriptApp.EventType.CLOCK &&
          triggers[i].getTriggerSource() == ScriptApp.TriggerSource.CLOCK &&
          spreadsheetIdSource == spreadsheetId) {
          // Log trigger

          console.log('Sheets: ' + 'Trigger time-based ID:', triggers[i].getUniqueId());
          console.log('Sheets: ' + 'Trigger time-based source sheet ID:', triggers[i].getTriggerSourceId());
          //console.log('Sheets: ' + 'Trigger time-based source:', triggers[i].getTriggerSource()); 
          //console.log('Sheets: ' + 'Trigger time-based event type:', triggers[i].getEventType());
          //console.log('Sheets: ' + 'Trigger time-based function:', triggers[i].getHandlerFunction());
      }
  }
}

function triggerClockDeleteForSheet(spreadsheetId: string) {
    // Delete time-based triggers for the spreadsheet
    // NOTE: This won't work because getTriggerSourceId() returns null for CLOCK triggers !!!!

    var triggers = ScriptApp.getProjectTriggers();

    for (var i = 0; i < triggers.length; i++) {
        let spreadsheetIdSource = triggers[i].getTriggerSourceId();

        if (triggers[i].getEventType() == ScriptApp.EventType.CLOCK &&
            triggers[i].getTriggerSource() == ScriptApp.TriggerSource.CLOCK &&
            spreadsheetIdSource == spreadsheetId) {
            // Delete trigger

            ScriptApp.deleteTrigger(triggers[i]);
        }
    }

    console.log('Sheets: ' + 'Trigger time-based, deleted for spreadsheet:', spreadsheetId);
}

function triggerClockDeleteForTrigger(triggerId: string) {
    // Delete time-based trigger given its ID

    var triggers = ScriptApp.getProjectTriggers();

    for (var i = 0; i < triggers.length; i++) {
        if (triggers[i].getEventType() == ScriptApp.EventType.CLOCK &&
            triggers[i].getTriggerSource() == ScriptApp.TriggerSource.CLOCK &&
            triggers[i].getUniqueId() == triggerId) {
            // Delete trigger

            ScriptApp.deleteTrigger(triggers[i]);
            break;
        }
    }

    console.log('Sheets: ' + 'Trigger time-based, deleted for triggerId:', triggerId);
}

function triggerClockUpdateForSheet(
  spreadsheetId: string, organizationId: string,
  schedule: string, timezoneName: string, apiKey: string, emailConfig: any) {
    // Create CLOCK trigger for the sheet, which cannot run more often than every 1 hour for add-ins
    
    // First delete existing trigger for the spreadsheet (if one exists)
    const spreadsheetData = triggerDatabaseSelectFromSpreadsheet(spreadsheetId);

    if (spreadsheetData.refreshTriggerId && spreadsheetData.refreshTriggerId !== 'none') {
      console.log('Sheets: ' + 'Trigger time-based, deleting old trigger for spreadsheet:', spreadsheetId, spreadsheetData.refreshTriggerId);
      triggerClockDeleteForTrigger(spreadsheetData.refreshTriggerId);
    }

    // Remove old trigger info from the database
    triggerDatabaseUpdate(spreadsheetId, organizationId, '', '', '', '', emailConfig);

    // Define new trigger, parsing trigger schedule: (month=1,week=0,day,hour):13
    let scheduleParts = schedule.split(':');
    let recurrance = scheduleParts[0];

    let hour = 0;
    if (scheduleParts.length > 1) {
      hour = parseInt(scheduleParts[1]);
    }

    let recurranceParts = recurrance.split('=');
    let recurrancePeriod = recurranceParts[0];

    let recurranceValue = '';
    if (recurranceParts.length > 1) {
      recurranceValue = recurranceParts[1];
    }

    // Create trigger
    let trigger;
    let triggerId = '';
    console.log('Sheets: ' + 'Trigger time-based, creating:', spreadsheetId, schedule, recurrancePeriod, recurranceValue, hour, timezoneName);

    switch (recurrancePeriod) {
      case 'none': triggerId = 'none'; break;
      case 'hour': trigger = ScriptApp.newTrigger('onTriggerClock').timeBased().everyHours(1).inTimezone(timezoneName).create(); break;
      case 'day': trigger = ScriptApp.newTrigger('onTriggerClock').timeBased().everyDays(1).atHour(hour).inTimezone(timezoneName).create(); break;
      case 'month': trigger = ScriptApp.newTrigger('onTriggerClock').timeBased().onMonthDay(parseInt(recurranceValue)).atHour(hour).inTimezone(timezoneName).create(); break;
      case 'week': 
        switch (parseInt(recurranceValue)) {
          case 0: trigger = ScriptApp.newTrigger('onTriggerClock').timeBased().onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(hour).inTimezone(timezoneName).create(); break;
          case 1: trigger = ScriptApp.newTrigger('onTriggerClock').timeBased().onWeekDay(ScriptApp.WeekDay.MONDAY).atHour(hour).inTimezone(timezoneName).create(); break;
          case 2: trigger = ScriptApp.newTrigger('onTriggerClock').timeBased().onWeekDay(ScriptApp.WeekDay.TUESDAY).atHour(hour).inTimezone(timezoneName).create(); break;
          case 3: trigger = ScriptApp.newTrigger('onTriggerClock').timeBased().onWeekDay(ScriptApp.WeekDay.WEDNESDAY).atHour(hour).inTimezone(timezoneName).create(); break;
          case 4: trigger = ScriptApp.newTrigger('onTriggerClock').timeBased().onWeekDay(ScriptApp.WeekDay.THURSDAY).atHour(hour).inTimezone(timezoneName).create(); break;
          case 5: trigger = ScriptApp.newTrigger('onTriggerClock').timeBased().onWeekDay(ScriptApp.WeekDay.FRIDAY).atHour(hour).inTimezone(timezoneName).create(); break;
          case 6: trigger = ScriptApp.newTrigger('onTriggerClock').timeBased().onWeekDay(ScriptApp.WeekDay.SATURDAY).atHour(hour).inTimezone(timezoneName).create(); break;
        }
        break;
    }

    // Update database
    if (triggerId == 'none') {
      console.log('Sheets: ' + 'Trigger time-based, removed for spreadsheet:', spreadsheetId);
    }
    else if (trigger) {
      triggerId = trigger.getUniqueId();
      console.log('Sheets: ' + 'Trigger time-based, created for spreadsheet:', spreadsheetId, triggerId);
      triggerDatabaseUpdate(spreadsheetId, organizationId, triggerId, schedule, timezoneName, apiKey, emailConfig);
    }
    else {
      console.log('Sheets: ' + 'Trigger time-based, creation failed for spreadsheet:', spreadsheetId);
    }

    return triggerId;
}

function triggerClockCreateForCron() {
    // Create CLOCK trigger for daily cron job using dedicated spreadsheet
    const spreadsheetId = '1D9wcNGp6JejGd4HJZwCOy3vM0xJwuD8q_0TsrXprqfk';

    let triggerId = '1357026835970624389'; // Capture the trigger ID here in case I need to delete it
    //triggerClockDeleteForTrigger(triggerId);

    // Create daily trigger
    const timezoneName = 'America/Los_Angeles';
    const triggerHour = 0;
    let trigger = ScriptApp.newTrigger('onTriggerClock').timeBased().everyDays(1).atHour(triggerHour).inTimezone(timezoneName).create();

    if (trigger) {
      triggerId = trigger.getUniqueId();
      console.log('Sheets: ' + 'Trigger time-based, created for cron:', spreadsheetId, triggerId);
    }
    else {
      console.log('Sheets: ' + 'Trigger time-based, creation failed for cron:', spreadsheetId);
    }
}

// Trigger time-based callback

function onTriggerClock(e: any) {
  //console.log('Sheets: ' + 'Trigger time-based fired:', e);
  //{week-of-year=39.0, authMode=FULL, triggerUid=4911997, day-of-month=21.0, second=55.0, day-of-week=1.0, minute=2.0, hour=17.0, month=9.0, timezone=UTC, year=2020.0}

  // Handle daily cron to check sheet status OR run refresh of reports for a spreadsheet
  const triggerId = e.triggerUid.toString();
  const triggerIdCron = '1357026835970624389';

  if (triggerId === triggerIdCron) {
    cronUpdateStatus();
  } else {
    triggerClockHandler(triggerId);
  }
}

async function triggerClockHandler(triggerId: string) {
    // Get spreadsheet data from the database from triggerId and refresh the spreadsheet reports
    
    try {
        const spreadsheetData = triggerDatabaseSelectFromTrigger(triggerId);
        console.log('Sheets: ' + 'Trigger time-based, spreadsheet data from database:', triggerId, spreadsheetData);

        let isDeleteTrigger = false;
        if (spreadsheetData.status && spreadsheetData.status === 'deleted') {
          isDeleteTrigger = true;
        }

        if (spreadsheetData.spreadsheetId && !isDeleteTrigger) {
            // Get spreadsheet
            const spreadsheetId = spreadsheetData.spreadsheetId;
            const timezoneName = spreadsheetData.refreshTimezone;
            const apiKey = spreadsheetData.refreshApiKey;

            // If the spreadsheet doesn't exist, throws exception: 'Unexpected error while getting the method or property openById on object SpreadsheetApp.'
            const spreadsheet = SpreadsheetApp.openById(spreadsheetId);

            // Check sheets integration status using the first report organizationId
            let reportList: Report[] = reports.getReports(spreadsheetId);
            if (reportList.length > 0) {
              const organizationId = reportList[0]['Organization ID'];
              const integrationStatus = await api.getSheetsIntegration(organizationId);

              if (integrationStatus === 'paused') {
                console.log('Sheets: ' + 'Trigger time-based, sheets integration is paused for organization', organizationId);
                return;
              }
            }

            // Refresh reports
            // Hourly updates should not update reports with a date range '... to yesterday' or 'Custom' every hour. Do these reports twice per day at midnight and noon
            const isScheduledRefresh = true;
            const isScheduledHourly = spreadsheetData.refreshSchedule.indexOf('hour') !== -1;
            const isScheduledHourlyUpdateAll = (new Date()).getHours() === 0 || (new Date()).getHours() === 12;

            console.log('Sheets: ' + 'Trigger time-based, refreshing reports:', spreadsheetId, isScheduledRefresh, isScheduledHourly, isScheduledHourlyUpdateAll);
            const results = await reports.refreshReports('', spreadsheetId, apiKey, isScheduledRefresh, isScheduledHourly, isScheduledHourlyUpdateAll);
            
            // Set date of last refresh (in timezone of spreadsheet)
            const range = spreadsheet.getRange('PMA Configuration!Z1');
            const date = new Date().toLocaleString('en-US', { timeZone: timezoneName }); // E.G. 'America/Los_Angeles'
            const message = 'Last refresh: ' + date;  
            range.setValues([[message]]);

            // Check for errors
            let isError = false;
            let successCount = 0;
            let messageError = '';
            
            results.forEach(result => {
              if (result.isError) { 
                isError = true;
                messageError = messageError + result.reportName + ': ' + result.message + '\n\n';
              } else {
                successCount++;
              }
            });

            if (results.length > 1) {
              messageError = successCount.toString() + ' report(s) refreshed\nThe following reports had errors:\n\n' + messageError;
            }

            console.log('Sheets: ' + 'Trigger time-based, refreshed reports:', spreadsheetId, isError, messageError, results);

            // Send email alert on error
            if (isError && spreadsheetData.email && spreadsheetData.email.isEmailOnError) {
              console.log('Sheets: ' + 'Trigger time-based, sending email on error:', spreadsheetId, messageError);
              emailError(spreadsheetData.spreadsheetId, spreadsheetData.email.toEmailErrorCsv, 'Power My Analytics scheduled refresh error', messageError);
            }

            // Send email with reports if there is no error
            if (!isError && spreadsheetData.email && spreadsheetData.email.isEmail) {
              console.log('Sheets: ' + 'Trigger time-based, sending email with reports:', spreadsheetId);
              emailReports(spreadsheetData.spreadsheetId, spreadsheetData.email);
            }
        }

        if (isDeleteTrigger) {
          // Delete the trigger for missing spreadsheet
          console.log('Sheets: ' + 'Trigger time-based, deleting for missing spreadsheet:', triggerId);
          triggerClockDeleteForTrigger(triggerId);

          // Remove trigger info from the database
          if (spreadsheetData.organizations && Array.isArray(spreadsheetData.organizations) && spreadsheetData.organizations.length > 0) {
            triggerDatabaseUpdate(spreadsheetData.spreadsheetId, spreadsheetData.organizations[0], '', '', '', '', {});
          }  
        }
    } catch(e) {
        console.log('Sheets: ' + 'Trigger time-based, exception:', e);
        dbLog('', 'triggerClockHandler', e.name, e.message);
    }
}

function triggerClockHandlerTest() {
  triggerClockHandler('6733443000949079246');
}

function triggerClockHandlerTestMissingSpreadsheet() {
    // The spreadsheet was deleted, yet it is still accessible. Hmm.

    try {
        const spreadsheet = SpreadsheetApp.openById('19ahX_3kqAM8XsurLuhqfp2ZxOJZgYq9OksDN8ZwWKzo');
        console.log('Sheets: ' + 'Trigger time-based, missing spreadsheet:', spreadsheet);

        const sheet = spreadsheet.getSheetByName('PMA Configuration');
        console.log('Sheets: ' + 'Trigger time-based, missing spreadsheet sheet:', sheet);
    } catch(e) {
        console.log('Sheets: ' + 'Trigger time-based, exception:', e);
    }
}

// Cron to update sheet status

function cronUpdateStatus() {
  // Get a list of all active Google Sheets sheets and check each for existence, marking spreadsheet as 'deleted' if it does not exist

  const organizationId = 'LythOlpWZHzQFv6XPeRV';
  const token = '0cc12bff-86b6-410a-b9a6-fb4c796a3068';
  const isTest = false;
  let sheets;

  if (isTest) {
    sheets = [
      { spreadsheetId: '1-LvfkhJA63vu9-fru10RbXoRhZCGy5x_kc-3N9ax2ks' }, // exists
      { spreadsheetId: '19TTmHiHxumEXgefCdIgmQ6Hbx1wHiDmyfBJ6gU-sDtM' }, // deleted
      { spreadsheetId: '1hKgnIsYojqvuSD_ZC8g_YPNKzujkqlo4Bl4YFtyWfOc' } // deleted
    ];
  } else {
    sheets = getActiveGoogleSheets();
  }

  console.log('Sheets: ' + 'Cron spreadsheet check all:', sheets.length);

  let count = 0;
  for (const sheet of sheets) {
    count++;

    if (sheet.spreadsheetId) {
      // Check for existence of sheet
      const spreadsheetId = sheet.spreadsheetId;
      let status = 'active';
      
      try {
        console.log('Sheets: ' + 'Cron spreadsheet check:', spreadsheetId, count, sheets.length);
        const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
        console.log('Sheets: ' + 'Cron spreadsheet opened:', spreadsheetId);
      } catch (e) {
        // Exception when document has been deleted:  "Document xxxxx is missing (perhaps it was deleted, or you don't have read access?)"
        // Exception when document exists but with no permssion:  "You do not have permission to access the requested document."
        console.log('Sheets: ' + 'Cron spreadsheet not opened:', spreadsheetId, e);
   
        if (e.message.indexOf('is missing') > -1) {
          console.log('Sheets: ' + 'Cron spreadsheet, marking as deleted:', spreadsheetId);
          status = 'deleted';
        }
      }

      // Update sheet status
      const usageData = {
        'spreadsheetId': spreadsheetId,
        'updateType': 'status',
        'status': status
      };

      const url = api.backend + 'http-sheets/' + spreadsheetId + '/usage?organizationId=' + organizationId;
      try {
        UrlFetchApp.fetch(url, {
          method: 'post',
          headers: { Authorization: 'Bearer ' + token},
          contentType: 'application/json',
          payload: JSON.stringify(usageData),
          muteHttpExceptions: true
        });
      } catch (e) {
        console.log('Sheets: ' + 'Exception in cronUpdateStatus():', e);
        dbLog(organizationId, 'cronUpdateStatus', e.name, e.message);
      }

      // Pause between checks
      Utilities.sleep(300);
    }
  }

  console.log('Sheets: ' + 'Cron finished');
}

// Firestore REST access

function triggerDatabaseTest() {
    const spreadsheetData = triggerDatabaseSelectFromTrigger('1228983466787435189')
    console.log('Sheets: ' + 'Trigger time-based, data from database:', spreadsheetData);
}

function triggerDatabaseSelectFromTrigger(triggerId: string) {
    // Get the sheets document from the triggerId

    const url = api.backend + 'http-sheets?refreshTriggerId=' + triggerId + '&appSecret=' + appSecret + '&isAllData=1';

    let json;
    try {
        const response = UrlFetchApp.fetch(url, {
            muteHttpExceptions: true
        });

        json = JSON.parse(response.getContentText());
        console.log('Sheets: ' + 'triggerDatabaseSelectFromTrigger:', json);
        return json;
    } catch (e) {
        console.log('Sheets: ' + 'Exception in triggerDatabaseSelectFromTrigger():', e);
        dbLog('', 'triggerDatabaseSelectFromTrigger', e.name, e.message);
        return {};
    }
}

function triggerDatabaseSelectFromSpreadsheet(spreadsheetId: string) {
    // Get spreadsheet document by spreadsheetId
    // NOTE: The user must be in the users subcollection for the sheet document !

    const url = api.backend + 'http-sheets?spreadsheetId=' + spreadsheetId + '&isAllData=1';
    const token = api.getOAuthService().getAccessToken();

    let json;
    try {
        const response = UrlFetchApp.fetch(url, {
            headers: {Authorization: 'Bearer ' + token},
            muteHttpExceptions: true
        });

        json = JSON.parse(response.getContentText());
        console.log('Sheets: ' + 'triggerDatabaseSelectFromSpreadsheet:', json);
        return json;
    } catch (e) {
        console.log('Sheets: ' + 'Exception in triggerDatabaseSelectFromSpreadsheet():', e);
        dbLog('', 'triggerDatabaseSelectFromSpreadsheet', e.name, e.message);
        return 'none';
    }  
}

function triggerDatabaseUpdate(
    spreadsheetId: string, organizationId: string,
    triggerId: string, schedule: string, timezoneName: string, apiKey: string, emailConfig: any) {

    // Update trigger info in the spreadsheet document

    const url = api.backend + 'http-sheets/' + spreadsheetId + '/trigger?organizationId=' + organizationId;
    const token = api.getOAuthService().getAccessToken();

    const data = {
        'platform': 'sheets',
        'refreshTriggerId': triggerId,
        'refreshSchedule': schedule,
        'refreshTimezone': timezoneName,
        'refreshApiKey': apiKey,
        'email': emailConfig
    }

    try {
        UrlFetchApp.fetch(url, {
            method: 'post',
            headers: { Authorization: 'Bearer ' + token},
            contentType: 'application/json',
            payload: JSON.stringify(data),
            muteHttpExceptions: true
        });
    } catch (e) {
        console.log('Sheets: ' + 'Exception in triggerDatabaseUpdate():', e);
        dbLog(organizationId, 'triggerDatabaseUpdate', e.name, e.message);
    }
}

function getActiveGoogleSheets() {
  // Get the sheets documents for all active Google Sheets

  const refreshTriggerId = 'checkStatus';
  const url = api.backend + 'http-sheets?refreshTriggerId=' + refreshTriggerId + '&appSecret=' + appSecret;

  try {
    const response = UrlFetchApp.fetch(url, {
        muteHttpExceptions: true
    });

    const json = JSON.parse(response.getContentText());

    if ('executionId' in json) { // 404 due to lack of sheets to check
      return [];
    } else {
      return json;
    }
  } catch (e) {
    console.log('Sheets: ' + 'Exception in getActiveGoogleSheets():', e);
    dbLog('', 'getActiveGoogleSheets', e.name, e.message);
    return [];
  }
}

// Email

function emailError(spreadsheetId: string, to: string, subject: string, body: string) {
  // Send error email

  const sheetLink = 'https://docs.google.com/spreadsheets/d/' + spreadsheetId;
  body = body + '\n\n' + sheetLink;

  const dailyQuotaRemaining = MailApp.getRemainingDailyQuota();
  console.log('Sheets: ' + 'Email daily quota remaining:', dailyQuotaRemaining);

  if (dailyQuotaRemaining > 0) {
    console.log('Sheets: ' + 'Email error sending:', to, subject, body);
    MailApp.sendEmail(to, subject, body);
    console.log('Sheets: ' + 'Email error sent:', to, subject, body);
  }
}

function emailReports(spreadsheetId: string, emailConfig: any) {
  // Get spreadsheet
  const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
  const spreadsheetName = spreadsheet.getName();
  const sheetId = spreadsheet.getId();
  const sheetLink = 'https://docs.google.com/spreadsheets/d/' + sheetId;

  // Get attachement, PDF only, containing all sheets with no options. NOT USED
  //const attachment = spreadsheet.getAs(MimeType.PDF).setName(emailConfig.attachmentFilename);

  // Get attachement, various formats, for individual sheets
  const url = 'https://docs.google.com/spreadsheets/d/SS_ID/export?'.replace('SS_ID', sheetId);

  // Attachment options are only valid for 'pdf' format.  Options: [pdf, csv, xlsx, xls]
  // NOTE: File format 'xls' doesn't work!
  // NOTE: Option gridlines doesn't work!

  const exportOptionsCsv = 'format=csv&gid=';
  const exportOptionsXlsx = 'format=xlsx&gid=';
  const exportOptionsXls = 'format=xls&gid=';
  const exportOptionsPdf = 'exportFormat=pdf&format=pdf' +
    (emailConfig.attachmentOptionPortrait ? '&portrait=true' : '&portrait=false') +
    (emailConfig.attachmentOptionFitWidth ? '&fitw=true' : '&fitw=false') +
    (emailConfig.attachmentOptionGridLines ? '&gridlines=true' : '&gridlines=false') +
    '&size=letter' + // paper size legal / letter / A4
    '&pagenumbers=false' + // hide page numbers 
    '&sheetnames=false' + // hide optional headers and footers
    '&printtitle=false' + // hide optional headers and footers
    '&source=labnol' + // ?
    '&fzr=false' + // do not repeat row headers (frozen rows) on each page
    '&gid='; // the sheet ID
    // Additional params (for PDF)
      /*
      + '&scale=1'                      //1= Normal 100% / 2= Fit to width / 3= Fit to height / 4= Fit to Page
      + '&top_margin=0.00'              //All four margins must be set!
      + '&bottom_margin=0.00'           //All four margins must be set!
      + '&left_margin=0.00'             //All four margins must be set!
      + '&right_margin=0.00'            //All four margins must be set!
      + '&printnotes=false'             //true/false
      + '&pageorder=2'                  //1= Down, then over / 2= Over, then down
      + '&horizontal_alignment=CENTER'  //LEFT/CENTER/RIGHT
      + '&vertical_alignment=TOP'       //TOP/MIDDLE/BOTTOM
      + '&sheetnames=false'             //true/false
      + '&fzr=false'                    //true/false frozen rows
      + '&fzc=false'                    //true/false frozen cols
      + '&attachment=false'             //true/false
      */
    // Additional params for specfic range (for PDF)
      /*
      '&ir=false' +  //seems to be always false
      '&ic=false' +  //same as ic
      '&r1=0' +      //Start Row number - 1, so row 1 would be 0 , row 15 wold be 14
      '&c1=0' +      //Start Column number - 1, so column 1 would be 0, column 8 would be 7   
      '&r2=40' +     //End Row number
      '&c2=5';       //End Column number
      */

  // When multiple sheets are attached the filenames will be the sheet names.  Otherwise use the given filename or the spreadsheet name.
  let attachmentsCount = 0;
  const sheetsList = spreadsheet.getSheets();

  for (let i = 0; i < sheetsList.length; i++) {
    const sheetName = sheetsList[i].getName();

    if (sheetName.indexOf('PMA Config') > -1) {
      continue;
    }

    if (emailConfig.sheet === 'all' || emailConfig.sheet === sheetsList[i].getName()) {
      attachmentsCount++;
    }
  }

  let attachmentNameIsSheetName = false;
  if (attachmentsCount > 1) {
    attachmentNameIsSheetName = true;
  }

  console.log('Sheets: ' + 'Email attachments prepare:', attachmentsCount);

  // Build attachments
  const tokenOAuth = ScriptApp.getOAuthToken();
  var requestParams = {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${tokenOAuth}`
    },
    muteHttpExceptions: true
  };

  const blobs = [];
  let blobIndex = 0;
  for (let i = 0; i < sheetsList.length; i++) {
    const sheetName = sheetsList[i].getName();

    if (sheetName.indexOf('PMA Config') > -1 || sheetName.indexOf('SupermetricsQueries') > -1) {
      continue;
    }
    
    if (emailConfig.sheet === 'all' || emailConfig.sheet === sheetsList[i].getName()) {
      let urlOptions = '';
      switch (emailConfig.attachmentType) {
        case 'pdf': urlOptions = exportOptionsPdf; break;
        case 'csv': urlOptions = exportOptionsCsv; break;
        case 'xlsx': urlOptions = exportOptionsXlsx; break;
        case 'xls': urlOptions = exportOptionsXls; break;
      }

      const urlRequest = url + urlOptions + sheetsList[i].getSheetId();
      console.log('Sheets: ' + 'Email attachment request:', blobIndex, urlRequest);

      try {
        const response = UrlFetchApp.fetch(urlRequest, requestParams);

        let blobName;
        if (attachmentNameIsSheetName) {
          blobName = sheetsList[i].getName();
        } else if (emailConfig.attachmentFilename !== '') {
          blobName = emailConfig.attachmentFilename;
        } else {
          blobName = spreadsheetName;
        }
        
        blobName = blobName + '.' + emailConfig.attachmentType;
        console.log('Sheets: ' + 'Email attachment:', blobIndex, blobName);
        blobs[blobIndex] = response.getBlob().setName(blobName);
      } catch (e) {
        console.log('Sheets: ' + 'Exception in emailReports():', e);
        dbLog('', 'emailReports', e.name, e.message);
      }

      blobIndex++;
    }
  }

  // Zip multiple attachments. NOT USED
  //const zipName = spreadsheetName + '.zip';
  //const zipBlob = Utilities.zip(blobs).setName(zipName);

  // Send email

  const dailyQuotaRemaining = MailApp.getRemainingDailyQuota(); // 1500 per day
  console.log('Sheets: ' + 'Email daily quota remaining:', dailyQuotaRemaining);

  if (dailyQuotaRemaining < 100) {
    dbLog('', 'emailReports', 'Email daily quota warning', dailyQuotaRemaining.toString());
  }

  if (dailyQuotaRemaining > 0) {
    console.log('Sheets: ' + 'Email sending:', emailConfig.toEmailCsv, emailConfig.subject, blobs.length);

    // Build email body with optional link to spreadsheet
    let emailBody = emailConfig.body;

    if (emailConfig.bodyHtml !== '') {
      emailBody = emailConfig.bodyHtml;

      if (emailConfig.attachmentOptionSheetLink) {
        emailBody = emailBody + '<br/><br/>' + sheetLink;
      }
    } else {
      if (emailConfig.attachmentOptionSheetLink) {
        emailBody = emailBody + '\n\n' + sheetLink;
      }
    }

    MailApp.sendEmail(emailConfig.toEmailCsv, emailConfig.subject, emailBody, {
      htmlBody: emailBody,
      name: emailConfig.senderName,
      cc: emailConfig.cc,
      bcc: emailConfig.bcc,
      replyTo: emailConfig.replyTo,
      attachments: blobs
      //,attachments: zipBlob
    });

    console.log('Sheets: ' + 'Email sent:', emailConfig.toEmailCsv, emailConfig.subject);
  }
}
