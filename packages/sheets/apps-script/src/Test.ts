// Tests

function testPropertyStore() {
  const prop = PropertiesService.getUserProperties();
  console.log('Sheets:' + ' User Properties:', prop);
}

async function testIntegrationStatus() {
  // Check sheets integration status using the first report organizationId

  const spreadsheetId = '1o-MDj8EKTcz2wXoX7uv2vGjbRNhN_nLZtUk1g7AD7PI';

  let reportList: Report[] = reports.getReports(spreadsheetId);
  if (reportList.length > 0) {
    const organizationId = reportList[0]['Organization ID'];
    console.log('Sheets: ' + 'Sheets integration organizationId:', organizationId);

    const integrationStatus = await api.getSheetsIntegration(organizationId);
    console.log('Sheets: ' + 'Sheets integration status', integrationStatus);

    if (integrationStatus === 'paused') {
      console.log('Sheets: ' + 'Sheets integration is paused for organization', organizationId);
      return;
    }
  }
}

function testEmailReports() {
  const spreadsheetId = '18xHVX-ddQng9DbCRUOCNC20KR9PR4CIOmQlQ7L2ALh0';

  const emailConfig = {
    isEmail: true,
    isEmailOnError: true,
    toEmailCsv: 'brian.diloreto@powermyanalytics.com',
    toEmailErrorCsv: 'brian.diloreto@powermyanalytics.com',
    subject: 'Power My Analytics scheduled refresh',
    body: 'Your scheduled Power My Analytics report',
    bodyHtml: '',
    senderName: 'Power My Analytics',
    replyTo: 'noreply@powermyanalytics.com',
    cc: 'briandiloreto@gmail.com',
    bcc: '',
    sheet: 'Sheet1',
    attachmentType: 'pdf',
    attachmentFilename: 'Test attachment 11',
    attachmentOptionSheetLink: true,
    attachmentOptionPortrait: true,
    attachmentOptionFitWidth: true,
    attachmentOptionGridLines: true,
  };

  emailReports(spreadsheetId, emailConfig);
}

function testMoment() {
  // Test conversion from server timezone ('Asia/Jerusalem') to spreadsheet timezone
  // NOTE: Moment objects created using toDate() are not actually Date objects !!
  const timezone = 'America/Los_Angeles';
  const current = new Date();
  const currentConverted = moment(current).tz(timezone).format('YYYY-MM-DD HH:mm:ss');
  const test1 = new Date(currentConverted);
  const test2 = adjustTimezoneMoment(current, timezone);
  console.log('Sheets: ' + 'Moment tests:', current, test1, test2);

  try {
    const timeString = '2021-07-09T00:00:00.000';
    let dateConverted = moment.tz(timeString, timezone).toDate();
    console.log('Sheets: ' + 'Moment test spreadsheet:', timeString, dateConverted);

    const spreadsheet = SpreadsheetApp.openById('18xHVX-ddQng9DbCRUOCNC20KR9PR4CIOmQlQ7L2ALh0');
    const range = spreadsheet.getRange('PMA Configuration!D1');
    range.setValues([[new Date(timeString)]]);

    // const range = spreadsheet.getRange('PMA Configuration!E1');
    // range.setValues([[dateConverted]]);
  } catch (e) {
    console.log('Sheets: ' + 'Moment exception:', e);
  }
}

function testCurrency() {
  //const spreadsheet = SpreadsheetApp.openById('18xHVX-ddQng9DbCRUOCNC20KR9PR4CIOmQlQ7L2ALh0');
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = spreadsheet.getSheets()[0];
  let range = sheet.getRange(1, 1, 1, 1);

  const numberFormat = '[$CHF]' + '#,##0.00;' + '[$CHF]' + '(#,##0.00)';
  range.setNumberFormat(numberFormat);
  range.setValues([[1.23456]]);
}

function testCopySheetBetweenSpreadsheets() {
  const sourceId = '1GItPyskLQVjYN9HcMLDASmgnQn1IsQ9pduuiRGc6BNo';
  const destinationId = '18xHVX-ddQng9DbCRUOCNC20KR9PR4CIOmQlQ7L2ALh0';
  //console.log('Sheets: ' + 'testCopySheetBetweenSpreadsheets()');

  const spreadsheetSource = SpreadsheetApp.openById(sourceId);
  const spreadsheetDestination = SpreadsheetApp.openById(destinationId);

  var sheetSource = spreadsheetSource.getSheetByName('SheetTest');
  sheetSource.copyTo(spreadsheetDestination);
}

function testGetExternalReports() {
  // Get reports from external source
  //const sourceId = '1GItPyskLQVjYN9HcMLDASmgnQn1IsQ9pduuiRGc6BNo';
  const sourceId = '1KW8A2yk00hy7YhI758vswza0z9WBYO-mm5vDEDoBLm8';

  const reportsList = reports.getReports(sourceId);
  console.log('Sheets: ' + 'testGetExternalReports report:', reportsList[0]);
}

function testSpreadsheetAccess() {
  // Test opening spreadsheets that are missing or which are not accessible by current user
  try {
    const spreadsheet = SpreadsheetApp.openById('19ahX_3kqAM8XsurLuhqfp2ZxOJZgYq9OksDN8ZwWKzo');
    //const spreadsheet = SpreadsheetApp.openById('1-LvfkhJA63vu9-fru10RbXoRhZCGy5x_kc-3N9ax2ks'); // exists
    //const spreadsheet = SpreadsheetApp.openById('19TTmHiHxumEXgefCdIgmQ6Hbx1wHiDmyfBJ6gU-sDtM'); // deleted

    console.log('Sheets: ' + 'testSpreadsheetAccess success:');
  } catch (e) {
    console.log('Sheets: ' + 'testSpreadsheetAccess exception:', e);
  }
}

function testScheduledRefresh() {
  triggerClockHandler('4054274604925953188');
}

async function testAsyncItem(item: string) {
  console.log('testAsync BEGIN:', item);
  Utilities.sleep(5000);
  console.log('testAsync END:', item);
  return item;
}

async function testAsync() {
  // Apps script is not async !
  const items = ['a', 'b', 'c', 'd', 'e'];

  const itemsResult = await Promise.all(
    items.map(item => {
      return testAsyncItem(item);
    })
  );

  console.log('testAsync COMPLETED:', itemsResult);
}
function testGapsForAllTimezones() {
  const rangeStart = '2024-03-24';
  const rangeEnd = '2024-05-04';
  const exceptions: any[] = [];

  moment.tz.names().forEach((timezoneName: string) => {
    try {
      console.log(`test for timezoneName: ${timezoneName},`);
      const test = testGaps(timezoneName, rangeStart, rangeEnd);
      console.log(`test for timezoneName: ${timezoneName}, result: ${test}`);
    } catch (e) {
      const offset = moment.tz(timezoneName).format('Z');

      const offsetHours = parseInt(offset.split(':')[0]);

      exceptions.push({
        timezone: timezoneName,
        error: e,
        gmtOffset: offset,
        hourOffset: offsetHours,
      });
    }
  });

  if (exceptions.length > 0) {
    console.log('Exceptions encountered:');
    exceptions.forEach(exception => {
      const offsetSign = exception.hourOffset >= 0 ? '+' : '-';
      console.log(
        `Timezone: ${exception.timezone} (GMT${exception.gmtOffset}, ${offsetSign}${Math.abs(
          exception.hourOffset
        )} hours), Error: ${exception.error}`
      );
    });
  }
}
function testGaps(timezone: string, rangeStart: string, rangeEnd: string) {
  // Add parameters to testGaps
  let schema = [
    {
      name: 'date',
      requestColumn: 'date',
      label: 'Date',
      tables: [
        'campaigns_insights',
        'daily_insights',
        'event_by_device_insights',
        'event_by_hostname_insights',
        'events_insights',
        'geo_insights',
        'insights',
        'items_insights',
        'landing_pages_insights',
        'pages_insights',
        'traffics_insights',
      ],
      dataType: 'STRING',
      semantics: {conceptType: 'DIMENSION', semanticType: 'YEAR_MONTH_DAY', semanticGroup: 'DATETIME'},
      description: 'Year, month, and day.',
      join: [],
    },
    {
      name: 'sessions',
      requestColumn: 'sessions',
      label: 'Sessions',
      tables: [
        'campaigns_insights',
        'daily_insights',
        'event_by_device_insights',
        'event_by_hostname_insights',
        'events_insights',
        'geo_insights',
        'insights',
        'landing_pages_insights',
        'traffics_insights',
      ],
      dataType: 'NUMBER',
      semantics: {conceptType: 'METRIC', semanticGroup: 'NUMERIC', semanticType: 'NUMBER'},
      description: 'The number of sessions that began on your website or application.',
      dummy: {mean: 61639, round: true},
      join: [],
    },
  ];

  let data = [
    {date: '2024-03-25T00:00:00.000Z', sessions: 18},
    {date: '2024-03-31T00:00:00.000Z', sessions: 18},
    {date: '2024-04-01T00:00:00.000Z', sessions: 21},
    {date: '2024-04-02T00:00:00.000Z', sessions: 20},
    {date: '2024-04-06T00:00:00.000Z', sessions: 60},
    {date: '2024-04-07T00:00:00.000Z', sessions: 25},
    {date: '2024-04-08T00:00:00.000Z', sessions: 14},
    {date: '2024-04-09T00:00:00.000Z', sessions: 7},
    {date: '2024-04-10T00:00:00.000Z', sessions: 13},
    {date: '2024-04-11T00:00:00.000Z', sessions: 13},
    {date: '2024-04-12T00:00:00.000Z', sessions: 17},
    {date: '2024-04-13T00:00:00.000Z', sessions: 18},
    {date: '2024-04-14T00:00:00.000Z', sessions: 12},
    {date: '2024-04-15T00:00:00.000Z', sessions: 15},
    {date: '2024-04-16T00:00:00.000Z', sessions: 10},
    {date: '2024-04-17T00:00:00.000Z', sessions: 8},
    {date: '2024-04-18T00:00:00.000Z', sessions: 12},
    {date: '2024-04-19T00:00:00.000Z', sessions: 15},
    {date: '2024-04-20T00:00:00.000Z', sessions: 15},
    {date: '2024-04-21T00:00:00.000Z', sessions: 42},
    {date: '2024-04-22T00:00:00.000Z', sessions: 34},
    {date: '2024-04-23T00:00:00.000Z', sessions: 12},
    {date: '2024-04-24T00:00:00.000Z', sessions: 19},
    {date: '2024-04-25T00:00:00.000Z', sessions: 26},
    {date: '2024-04-26T00:00:00.000Z', sessions: 18},
    {date: '2024-04-27T00:00:00.000Z', sessions: 23},
    {date: '2024-04-28T00:00:00.000Z', sessions: 14},
    {date: '2024-04-29T00:00:00.000Z', sessions: 46},
    {date: '2024-04-30T00:00:00.000Z', sessions: 37},
    {date: '2024-05-01T00:00:00.000Z', sessions: 19},
    {date: '2024-05-02T00:00:00.000Z', sessions: 16},
    {date: '2024-05-03T00:00:00.000Z', sessions: 17},
  ];

  let options = {
    limit: 1000,
    orderBy: 'date',
    descending: false,
    showHeader: true,
    showHeaderColumns: true,
    showAllTimeValues: true,
    showNoData: true,
    showGridLines: true,
    showReadableDates: true,
  };

  let dateRange = {
    start: '2024-03-24',
    end: '2024-05-04',
    predefinedRangeName: 'Last X days:35',
    isIncludeToday: false,
  };
  let timezoneName = timezone;

  const startDate = moment.tz(rangeStart, timezoneName).toDate();
  const endDate = moment.tz(rangeEnd, timezone).toDate();
  const reportData = api.addReportDataGaps(schema, data, options, dateRange, timezoneName);
  //@ts-ignore
  const dataAmended = reportData.dataAmended;
  if (!moment(startDate).isSame(dataAmended[0].date, 'day')) {
    throw new Error('Sheets: ' + 'testGaps() start date mismatch');
  }
  if (!moment(endDate).isSame(dataAmended[dataAmended.length - 1].date, 'day')) {
    throw new Error('Sheets: ' + 'testGaps() end date mismatch');
  }

  for (let i = 1; i < dataAmended.length; i++) {
    const previousDateMoment = moment.tz(dataAmended[i - 1].date, timezoneName);
    const currentDateMoment = moment.tz(dataAmended[i].date, timezoneName);

    const expectedDateMoment = previousDateMoment.add(1, 'day');

    if (!expectedDateMoment.isSame(currentDateMoment, 'day')) {
      throw new Error('Sheets: ' + 'testGaps() gap detected');
    }
  }
  return 'success';
}
