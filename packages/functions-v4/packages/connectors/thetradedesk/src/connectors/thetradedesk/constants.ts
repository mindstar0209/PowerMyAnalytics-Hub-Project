import csvtojson from 'csvtojson';
import {toShortISO} from '@pma/shared/utils/date/date';

export async function convertTSVToJSON(text: string) {
  try {
    return await csvtojson({
      delimiter: '\t', // Specify tab as the delimiter
    }).fromString(text);
  } catch (err) {
    console.error('Error converting TSV to JSON:', err);
    return [];
  }
}

export const reportSchedulerBody: any = {
  ReportDateFormat: 'International',
  ReportDateRange: 'LastXDays',
  ReportFileFormat: 'TSV',
  ReportFrequency: 'Daily',
  ReportNumericFormat: 'International',
  ReportScheduleName: 'PMA - ReportScheduleName',
  ReportTemplateId: '168005',
  TimeZone: 'UTC',
  reportScheduleId: '77777',
  reportScheduleStatus: 'Disabled',
  LookbackDays: 7,
  IsCompleted: true,
  IncludeHeaders: true,
  scheduleStartDate: toShortISO(new Date()),
};
