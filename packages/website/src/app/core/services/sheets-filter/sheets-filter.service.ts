// src/app/services/sheets-filter.service.ts
import {Injectable} from '@angular/core';
import {SheetModel} from '@pma/shared/types/sheets';
import {UserModel} from '@pma/shared/types/user';

@Injectable({
  providedIn: 'root',
})
export class SheetsFilterService {
  constructor() {}

  filterSheets(sheets: SheetModel[], filterCriteria: string, user: UserModel, filterSearch: string): SheetModel[] {
    let sheetsFiltered = sheets;

    // Filter on spreadsheet name
    if (filterSearch !== '') {
      const filterSearchClean = filterSearch.toLowerCase();
      sheetsFiltered = sheets.filter(
        p => !p.spreadsheetName || p.spreadsheetName.toLowerCase().indexOf(filterSearchClean) > -1
      );
    }

    // Filter based on criteria
    switch (filterCriteria) {
      case 'organization':
        break;
      case 'user':
        if (user) {
          sheetsFiltered = sheetsFiltered.filter(s => s.users.find(u => u === user.uid));
        }
        break;
      case 'userNot':
        if (user) {
          sheetsFiltered = sheetsFiltered.filter(s => s.users.find(u => u !== user.uid));
        }
        break;
      case 'owner':
        if (user) {
          sheetsFiltered = sheetsFiltered.filter(s => s.spreadsheetOwner === user.email);
        }
        break;
      case 'ownerNot':
        if (user) {
          sheetsFiltered = sheetsFiltered.filter(s => s.spreadsheetOwner !== user.email);
        }
        break;
    }

    return sheetsFiltered;
  }
}
