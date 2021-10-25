import {Component, Input, OnInit} from '@angular/core';
import {TranslocoService} from '@ngneat/transloco';
import {BaseComponent} from '@shared/components/base/base.component';

@Component({
  selector: 'app-page-header',
  templateUrl: './page-header.component.html',
  styleUrls: ['./page-header.component.scss']
})
export class PageHeaderComponent extends BaseComponent implements OnInit {
  @Input() page: string;
  translationPathRoot = 'app.page.header.';

  title: string;
  description: string;
  extras: any;
  image: string;
  imageDefault = 'super-girl.png';

  pageImages = {
    // Reports
    reportsDataStudio: 'data-studio.svg',
    reportsGoogleSheets: 'google-sheets.png',
    reportsExcel: 'excel.png',
    // Sources
    sources: 'sources.svg',
    sourcesAdd: 'sources.svg',
    // Exports
    api: 'export-api.svg',
    googleAnalytics: 'export-ga.svg',
    sql: 'export-sql.svg',
    bigquery: 'export-bigquery.svg',
    // Tools
    dataExplorer: 'tools-explorer.svg',
    schema: 'tools-schema.svg',
    templates: 'tools-templates.svg',
  };

  pageExtras = {
    reportsGoogleSheets: {
      linkAddon: 'https://workspace.google.com/marketplace/app/data_connnector/606653648723',
      linkIntegration: 'https://support.powermyanalytics.com/portal/en/kb/articles/google-sheets-data-integration-guide'
    },
    reportsExcel: {
      linkAddon: 'https://appsource.microsoft.com/en-us/product/office/WA200002101',
      linkIntegration: 'https://support.powermyanalytics.com/portal/en/kb/articles/microsoft-excel-data-integration-guide'
    },
    api: {
      linkAPI: 'https://app.swaggerhub.com/apis/AmitMY/PowerMyAnalytics/1.0.0'
    }
  };

  constructor(private transloco: TranslocoService) {
    super();
  }

  ngOnInit() {
    // Get header image and text
    const translationPath = this.translationPathRoot + this.page;
    this.title = this.transloco.translate(translationPath + '.title');
    this.description = this.transloco.translate(translationPath + '.description');
    this.image = (this.page in this.pageImages) ? this.pageImages[this.page] : this.imageDefault;
    // console.log('Header:', this.image, this.title, this.description);

    // Get header extras
    if (this.page in this.pageExtras) {
      this.extras = this.pageExtras[this.page];
      // console.log('Header extras:', this.extras);
    }
  }
}
