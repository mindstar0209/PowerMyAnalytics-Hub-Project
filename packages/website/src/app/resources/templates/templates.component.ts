import {Component, OnInit} from '@angular/core';
import {TranslocoService} from '@ngneat/transloco';
import {Select, Store} from '@ngxs/store';
import {Observable} from 'rxjs';
import {filter, map, switchMap, takeUntil, tap} from 'rxjs/operators';
import {OrganizationsState} from '@core/store/organizations/organizations.state';
import {TemplatesStateModel} from '@core/store/templates/templates.state';
import {ConnectorsStateModel} from '@core/store/connectors/connectors.state';
import {ConnectorModel} from '@pma/shared/types/connector/connector.model';
import {OrganizationModel} from '@pma/shared/types/organization';
import {TemplateImage, TemplateModel} from '../../../../../shared/types/template';
import {BaseComponent} from '@shared/components/base/base.component';
import {MatDialog, MatDialogRef} from '@angular/material/dialog';
import {ProgressComponent} from 'src/app/components/progress/progress.component';
import {AngularFireStorage} from '@angular/fire/compat/storage';
import {cloneDeep, orderBy} from 'lodash';
import {TemplateDialogComponent} from './components/template-dialog/template-dialog.component';
import {connectorsGoogle} from '@pma/shared/utils/connectors/connectors';
import {TemplateAddDialogComponent} from './components/template-add-dialog/template-add-dialog.component';
import {AddTemplate} from '@core/store/templates/templates.actions';
import {MatSnackBar} from '@angular/material/snack-bar';
import {TemplateFileUploadService} from '@core/services/template-file-upload/templatefileupload.service';

@Component({
  selector: 'app-templates',
  templateUrl: './templates.component.html',
  styleUrls: ['./templates.component.scss'],
})
export class TemplatesComponent extends BaseComponent implements OnInit {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.auth.user) user$: Observable<any>;
  @Select(state => state.connectors) connectors$: Observable<ConnectorsStateModel>;
  @Select(state => state.templates) templatesState$: Observable<TemplatesStateModel>;

  loaderDialog: MatDialogRef<ProgressComponent>;

  // State
  isLoadedTemplates = false;
  isLoadedImages = false;
  isLoadedAll = false;
  isAdmin = false;

  // Templates list
  templates: TemplateModel[] = [];
  templatesFiltered: TemplateModel[] = [];

  // Filter on search string
  filterSearch = '';

  // Filter on connector
  filterConnectorType = '';
  connectorsFiltered: ConnectorModel[] = [];
  connectorTypes: string[] = [];
  updateImages: boolean = true;

  // Filter on platform
  filterPlatform = 'all';
  filtersPlatform: any[] = [
    {name: '-- ALL --', value: 'all'},
    {name: 'Looker Studio', value: 'lookerStudio'},
    {name: 'Google Sheets', value: 'sheets'},
    {name: 'Google Sheets + Looker Studio', value: 'sheetsLookerStudio'},
    // {name: 'Microsoft Excel', value: 'excel'}
  ];

  // Filter on category
  filterCategory = 'all';
  filtersCategory: any[] = [
    {name: '-- ALL --', value: 'all'},
    {name: 'Marketing - Advertising', value: 'marketing_advertising'},
    {name: 'Marketing - SEM', value: 'marketing_sem'},
    {name: 'Marketing - SEO', value: 'marketing_seo'},
    {name: 'Marketing - Social Media', value: 'marketing_social'},
    {name: 'Marketing - Email', value: 'marketing_email'},
    {name: 'Agency / Client', value: 'agency_client'},
    {name: 'E-Commerce', value: 'e_commerce'},
    {name: 'Lead Generation', value: 'lead_generation'},
    {name: 'Web Analytics', value: 'web_analytics'},
  ];

  // Template images
  pathImages = 'screenshots';
  templateImages: TemplateImage[] = [];
  templateId: string = '';
  // Template links
  linkLookerStudio = 'https://lookerstudio.google.com/u/0/reporting/';
  linkGoogleSheets = 'https://docs.google.com/spreadsheets/u/0';

  constructor(
    private dialog: MatDialog,
    private transloco: TranslocoService,
    private store: Store,
    private storage: AngularFireStorage,
    private templateFileUploadService: TemplateFileUploadService,
    private snackBar: MatSnackBar
  ) {
    super();
  }

  ngOnInit(): void {
    this.loaderDialog = this.dialog.open(ProgressComponent, {panelClass: 'custom-loading-dialog'});

    // Get template images from storage
    this.getTemplateImages();

    this.user$.subscribe(user => {
      this.isAdmin = user?.isAdmin || false;
    });

    // Get connectors
    this.connectors$
      .pipe(
        filter(state => state && state.isInitialized),
        map(state => state.collection),
        tap((connectors: ConnectorModel[]) => {
          // Get active connectors sorted alphabetically
          this.connectorsFiltered = connectors
            .filter(c => c.provider !== 'google' || connectorsGoogle.findIndex(g => g === c.type) > -1)
            .sort((a, b) => (a.title.toLowerCase() > b.title.toLowerCase() ? 1 : -1));

          this.connectorTypes = connectors.map(c => c.type);
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    // Get templates
    this.templatesState$
      .pipe(
        filter(state => state && state.isInitialized),
        tap((state: TemplatesStateModel) => {
          this.templates = cloneDeep(state.templates.filter(t => !t.version || t.version >= 2)); // Need to modify these objects
          this.templates = orderBy(this.templates, ['number'], ['asc']);
          this.updateTemplatesList();

          this.isLoadedTemplates = true;
          // Assign images if the images are already loaded
          if (this.isLoadedImages) {
            this.assignTemplateImages();
          }

          if (state.currentTemplateId != this.templateId) {
            this.templateId = state.currentTemplateId;
          }
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();
  }

  updateTemplatesList() {
    this.filterTemplates();
    this.templatesFiltered = orderBy(this.templatesFiltered, ['number'], ['asc']);
  }

  filterTemplates() {
    // Filter on type and content
    const filterSearchClean = this.filterSearch.toLowerCase();

    this.templatesFiltered = this.templates.filter(
      f =>
        (this.filterSearch === '' ||
          [f.title, f.description].some(s => s.toLowerCase().indexOf(filterSearchClean) > -1)) &&
        (this.filterConnectorType === '' || f.connectors.indexOf(this.filterConnectorType) > -1) &&
        (this.filterPlatform === 'all' || f.platform === this.filterPlatform) &&
        (this.filterCategory === 'all' || f.categories.includes(this.filterCategory))
    );
  }

  public async getTemplateImages() {
    await this.downloadTemplateImages();
  }

  async downloadTemplateImages() {
    // Get template images for all templates
    const ref = this.storage.storage.ref(this.pathImages);
    const list = await ref.listAll();
    const prefixesFiltered = list.prefixes.filter(p => this.connectorTypes.indexOf(p.name) === -1);

    await Promise.all(
      prefixesFiltered.map(async prefix => {
        // Get items in the folder
        const prefixItems = await prefix.listAll();

        // Get image URL for each item
        await Promise.all(
          prefixItems.items.map(async item => {
            const urlImage = await item.getDownloadURL();

            this.templateImages.push({
              templateId: prefix.name,
              ref: item,
              url: urlImage,
              number: Number(item.name.split('.')[0]),
              title: item.name.replace('.png', ''),
            });
          })
        );
      })
    );

    this.isLoadedImages = true;

    // Assign images if the templates are loaded
    if (this.isLoadedTemplates) {
      this.assignTemplateImages();
    }
  }

  assignTemplateImages() {
    // Assign images to templates
    this.templates.forEach(template => {
      template.images = this.templateImages.filter(i => i.templateId === template.id);

      // Assuming screenshotNameOrderList is available in the template
      if (template.screenshotNameOrderList) {
        template.images.sort((a, b) => {
          return (
            template.screenshotNameOrderList.indexOf(a.title + '.png') -
            template.screenshotNameOrderList.indexOf(b.title + '.png')
          );
        });
      } else {
        template.images.sort((a, b) => (a.number > b.number ? 1 : -1));
      }
    });

    this.isLoadedAll = true;

    if (this.isLoadedAll && this.loaderDialog) {
      this.loaderDialog.close();
    }
  }

  openTemplateDirect(template: TemplateModel) {
    let url;

    switch (template.platform) {
      case 'dataStudio':
        url = this.linkLookerStudio + template.templateId;
        break;
      case 'sheetsDataStudio':
        url = this.linkLookerStudio + template.templateId;
        break;
      case 'sheets':
        url = this.linkGoogleSheets;
        break; // It is not possible to link to a Sheets template
    }

    if (url) {
      window.open(url, '_blank');
    }
  }

  openTemplate(template: TemplateModel) {
    // Show template dialog
    const dialogRef = this.dialog.open(TemplateDialogComponent, {
      data: {template},
      panelClass: ['template-dialog'],
      maxWidth: '100vw', // This must be applied directly, not via class template-dialog
    });
  }

  addTemplate() {
    const dialogRef = this.dialog.open(TemplateAddDialogComponent, {
      data: {title: 'addTitle'},
      minWidth: '450px',
      width: '50%',
      disableClose: true,
    });
    dialogRef.componentInstance.action
      .pipe(
        filter(Boolean),
        tap(() => ((dialogRef.componentInstance.isLoading = true), (this.updateImages = false))),
        switchMap(() => this.store.dispatch(new AddTemplate(dialogRef.componentInstance.newTemplate))),
        switchMap(() =>
          this.templateFileUploadService.uploadFiles(dialogRef.componentInstance.currentFile, this.templateId)
        ),
        tap(results => {
          results.forEach(({file, url}) => {
            this.templateImages.push({
              templateId: this.templateId,
              ref: url,
              url: url,
              number: Number(file.name.split('.')[0]),
              title: file.name.replace('.png', ''),
            });
          });

          if (results.length > 0) this.assignTemplateImages();
        }),
        tap(() => {
          dialogRef.close();
          const messsageNotify = this.transloco.translate('resources.templates.add.dialog.templateAdded');
          this.snackBar.open(messsageNotify, null, {duration: 3000});
        }),
        tap(() => dialogRef.close())
      )
      .subscribe();
  }

  addImages(data: TemplateImage[]) {
    data.forEach(item => this.templateImages.push(item));
    this.assignTemplateImages();
  }

  deleteImages(urls: string[], id: string) {
    urls.forEach(item => {
      this.templateImages = this.templateImages.filter(url => !(url.templateId === id && url.url === item));
    });
    this.assignTemplateImages();
  }
}
