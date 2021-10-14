import {Component, Inject} from '@angular/core';
import {TranslocoService} from '@ngneat/transloco';
import {Select, Store} from '@ngxs/store';
import {Observable} from 'rxjs';
import {BaseComponent} from '@shared/components/base/base.component';
import {TemplateModel} from '@pma/shared/types/template';
import {ConnectorsStateModel} from '@core/store/connectors/connectors.state';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';

export interface TemplateDialogData {
  template: TemplateModel;
}

@Component({
  selector: 'app-template-dialog',
  templateUrl: './template-dialog.component.html',
  styleUrls: ['./template-dialog.component.scss']
})
export class TemplateDialogComponent extends BaseComponent {
  @Select(state => state.connectors) connectors$: Observable<ConnectorsStateModel>;

  isLoading = false;
  template: TemplateModel;

  // Template links
  linkDataStudio = 'https://datastudio.google.com/u/0/reporting/';
  linkGoogleSheets = 'https://docs.google.com/spreadsheets/d/';

  constructor(private store: Store,
              private transloco: TranslocoService,
              private dialogRef: MatDialogRef<TemplateDialogComponent>,
              @Inject(MAT_DIALOG_DATA) private data: TemplateDialogData) {
    super();

    this.template = data.template;
    console.log('Template dialog:', this.template);
  }

  close() {
    this.dialogRef.close();
  }

  useTemplate() {
    let url;

    switch (this.template.platform) {
      case 'dataStudio':
        url = this.linkDataStudio + this.template.templateId;
        break;
      case 'sheetsDataStudio':
        url = this.linkDataStudio + this.template.templateId;
        break;
      case 'sheets':
        url = this.linkGoogleSheets + this.template.spreadsheetId;
        break; // It is not possible to link to a Sheets template
    }

    if (url) {
      window.open(url, '_blank');
    }
  }
}
