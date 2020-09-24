
export interface PublicSheetsData {
    spreadsheetId: string;
    platform: string;
    refreshTriggerId: string;
    refreshSchedule: string;
    organizations: Array<string>;
    connectors: Array<string>;
    tokens: Array<string>;
}
