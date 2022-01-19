export type SheetStatus = 'active' | 'deleted' | 'hidden';

export interface Sheet {
  status: SheetStatus;
  statusCheck: Date;
  platform: string;
  spreadsheetId: string;
  spreadsheetName: string;
  spreadsheetOwner: string; // Sheets-only (email)
  spreadsheetEditors: string; // Sheets-only (email CSV)
  ownerDisplayName?: string;
  ownerPhotoURL?: string;
  refreshTriggerId?: string;
  refreshSchedule?: string;
  refreshTimezone?: string;
  refreshApiKey?: string;
  email?: any;
  templateId: string;
}
