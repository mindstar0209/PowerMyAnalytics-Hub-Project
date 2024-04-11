import {toShortISO} from '@pma/shared/utils/date/date';
import {CSV2JSON} from '@pma-functions/shared/src/csv/csv-parser';

export async function convertTSVToJSON(text: string) {
  try {
    // Convert TSV text to CSV format by replacing tabs with commas
    const csvText = text.replace(/\t/g, ',');
    return CSV2JSON(csvText);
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

export function fixDate(dateStr: string) {
  const [day, month, year] = dateStr.split('/');
  const dateObject: Date = new Date(`${year}-${month}-${day}`);
  return dateObject;
}
