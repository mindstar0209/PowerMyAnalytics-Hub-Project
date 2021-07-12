import { Component, OnInit, ViewChild } from '@angular/core';
import { Select } from '@ngxs/store';
import { Observable } from 'rxjs';
import { distinctUntilChanged, filter, map, takeUntil, tap } from 'rxjs/operators';
import { BaseComponent } from '@shared/components/base/base.component';
import { OrganizationsState } from '@store/organizations/organizations.state';
import { OrganizationModel } from '@pma/shared/types/organization';
import { UserModel } from '@pma/shared/types/user';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';
import {currencies} from '@pma/shared/utils/currencies/currencies';
import {AgGridAngular} from 'ag-grid-angular';

type RequestState = 'requestInitial' | 'requestStarted' | 'requestError' | 'requestData';

@Component({
  selector: 'app-hub-sheets',
  templateUrl: './hub.component.html',
  styleUrls: ['./hub.component.scss']
})
export class HubSheetsComponent extends BaseComponent implements OnInit {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.auth.user) user$: Observable<UserModel>;

  // Sheets iFrame
  // iframeUrlOrigin = 'https://localhost:3000'; // Test
  iframeUrlOrigin = 'https://pma-sheets.web.app';
  sanitizedIframeUrl$: Observable<SafeUrl>;

  // User connections
  connectionsCount = 0;

  // AG Grid
  @ViewChild('agGrid') agGrid: AgGridAngular;

  private gridApi;
  private gridColumnApi;

  agGridCcolumnDefsDefault = {
    flex: 1,
    cellClass: 'number-cell',
    resizable: true,
  };

  agGridColumnDefs = [];
  agGridRowData = [];

  // Report request
  requestState: RequestState = 'requestInitial';
  requestErrorMessage = '';

  // Report data
  reportHeaderText = '';
  reportData: any;
  reportDataTest = {};

  fieldsDecimal: string[] = [];
  currencySymbol = '$';


  constructor(private sanitizer: DomSanitizer) {
    super();
  }

  ngOnInit() {
    // Check for existence of connections for the current user
    this.organization$.pipe(
      filter(Boolean),
      distinctUntilChanged(),
      tap((organization: OrganizationModel) => {
        this.connectionsCount = organization.connections.size;
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();

    // Observable of sanitized iframe URL
    this.sanitizedIframeUrl$ = this.user$.pipe(
      filter(Boolean),
      distinctUntilChanged(),
      map((user: UserModel) => {
        // Sanitize the iframe URL
        const url = this.iframeUrlOrigin + '/?platform=hub&apiKey=' + user.apiToken;
        const urlSanitized = this.sanitizer.bypassSecurityTrustResourceUrl(url);
        // console.log('iframe URL sanitized:', urlSanitized);
        return urlSanitized;
      }),
      takeUntil(this.ngUnsubscribe)
    );

    // Listen for data posted by child iframe
    window.addEventListener('message', (event) => {
      // console.log('Received message from iframe (JSON):', event);

      // Only trust data from a specific sender
      if (event.origin !== this.iframeUrlOrigin) {
        console.log('Received message from untrusted source:', event.origin);
        return;
      }

      // Handle message from iframe, either a status update or report data
      const messageData = JSON.parse(event.data);
      // console.log('Received message from iframe (OBJECT):', messageData);

      if ('status' in messageData) {
        switch (messageData.status) {
          case 'requestStart':
            this.requestState = 'requestStarted';
            break;

          case 'requestError':
            // Report request error
            this.requestState = 'requestError';
            this.requestErrorMessage = 'Error: ' + messageData.message;
            break;

          case 'requestData':
            // Report data received, acknowledge receipt
            // console.log('Acknowledge receipt of report data');
            (event.source as WindowProxy).postMessage('I received the report data. Thanks.', event.origin);

            // Prepare report data
            this.reportData = JSON.parse(event.data);
            this.prepareData();
            this.requestState = 'requestData';
            break;
        }
      }
    }, false);

    // Test data
    /*
    this.reportData = this.reportDataTest;
    this.prepareData();
    */
  }

  prepareData() {
    // Prepare data
    console.log('Report data to use:', this.reportData);

    // Distinguish decimal versus integer metrics by looking at values in first few values
    this.fieldsDecimal = [];
    this.reportData.schema.forEach((f: any, index: number) => {
      if (f.semantics && f.semantics.conceptType === 'METRIC' && (f.semantics.semanticType === 'NUMBER' || f.semantics.semanticGroup === 'NUMERIC')) {
        // Sample first few values
        let isDecimal = false;
        const rowsCountSample = 3;

        for (let i = 0; i < rowsCountSample; i++) {
          if (this.reportData.data.length > i && this.reportData.data[i][f.name] && this.reportData.data[i][f.name].toString().indexOf('.') !== -1) {
            isDecimal = true;
            break;
          }
        }

        if (isDecimal) {
          this.fieldsDecimal.push(f.name);
        }
      }
    });

    // Build column definitions
    this.agGridColumnDefs = this.reportData.schema.map((f: any, index: number) => {
      // Default formatter, handling null values
      let valueFormatter = (params) => params.value || '';

      // Custom formatters
      if (f.semantics && f.semantics.semanticGroup === 'DATETIME') {
        // Dates were alredy formatted on Sheets side
      } else if (f.semantics && f.semantics.semanticGroup === 'CURRENCY') {
        // Format currency
        valueFormatter = this.formatterMetricCurrency.bind(this);
        const countryCode = f.semantics.semanticType.replace('CURRENCY_', '');
        this.currencySymbol = currencies[countryCode].symbol;
      } else if (f.semantics && f.semantics.conceptType === 'METRIC' && (f.semantics.semanticType === 'NUMBER' || f.semantics.semanticGroup === 'NUMERIC')) {
        // Format metrics
        if (f.semantics && f.semantics.semanticType && f.semantics.semanticType === 'PERCENT') {
          valueFormatter = this.formatterMetricPercent.bind(this);
        } else {
          valueFormatter = this.formatterMetric.bind(this);
        }
      }

      return {
        field: f.name,
        headerName: this.cleanFieldName(f, true),
        valueFormatter,
        sortable: true,
        filter: true
      };
    });

    this.agGridRowData = this.reportData.data;
    this.reportHeaderText = this.reportData.header;
  }

  formatterMetric(params) {
    if (params.value) {
      // Format decimals
      if (this.fieldsDecimal.indexOf(params.colDef.field) > -1) {
        // Format percents to 3 decimals, otherwise format to 2 decimals
        const f = this.reportData.schema.find(field => field.name === params.colDef.field);

        if (f && f.semantics && f.semantics.semanticType && f.semantics.semanticType === 'PERCENT') {
          return (params.value * 100).toFixed(2);
        } else {
          return (params.value).toFixed(2);
        }
      } else {
        return params.value;
      }
    }

    return '';
  }

  formatterMetricCurrency(params) {
    let formatted = this.formatterMetric(params);
    if (formatted !== '') {
      formatted = this.currencySymbol + formatted;
    }

    return formatted;
  }

  formatterMetricPercent(params) {
    let formatted = this.formatterMetric(params);
    if (formatted !== '') {
      formatted = formatted + '%';
    }

    return formatted;
  }

  cleanFieldName(field: any, isShortened: boolean) {
    // Remove table names from field label
    let fieldNew = (field.label.indexOf('(') > 0 ? field.label.split(' (').slice(0, -1).join(' (') : field.label).replace(' [collection]', '');

    // Optionally truncate the field name for the mat-chip-list so that the 'delete' button is visibile
    if (isShortened) {
      fieldNew = fieldNew.substr(0, 40);
    }

    return fieldNew;
  }

  onGridReady(params) {
    console.log('onGridReady', params);

    this.gridApi = params.api;
    this.gridColumnApi = params.columnApi;
  }

  onExportCSV() {
    this.gridApi.exportDataAsCsv();
  }
}
