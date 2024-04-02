import {Component, Inject, Input, OnInit, Output} from '@angular/core';
import {FormControl, FormGroup, Validators} from '@angular/forms';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {ConnectorsStateModel} from '@core/store/connectors/connectors.state';
import {TemplatesStateModel} from '@core/store/templates/templates.state';
import {Select} from '@ngxs/store';
import {Observable, Subject} from 'rxjs';
import {filter, takeWhile, tap, takeUntil, catchError} from 'rxjs/operators';
import {Template, TemplateModel} from '@pma/shared/types/template';
import {v4} from 'uuid';
import {FileUploadService} from '@core/services/file-upload/file-upload.service';
import {BaseComponent} from '@shared/components/base/base.component';
import {DisplayError} from '@core/store/app/app.actions';
import {HttpErrorsService} from '@core/services/http-errors/http-errors.service';
import {Store} from '@ngxs/store';
import {CdkDragDrop, moveItemInArray} from '@angular/cdk/drag-drop';

const EDIT_TITLE = 'editTitle';

export interface DialogData {
  name: string;
  description: string;
  number?: number;
  url?: string;
  devices: Devices[];
  modes: Modes[];
  platformList: string[];
  categoryList: string[];
  connectorList: string[];
}

interface ConnectorData {
  collection: {
    [key: string]: {
      title: string;
      type: string;
      logoPath: string;
    };
  };
}

export interface AddDialogAction {
  primary: boolean;
  value: string;
  title?: string;
  callback?: () => any;
}

export interface Devices {
  name: string;
  checked: boolean;
  variations?: Devices[];
}

export interface Modes {
  name: string;
  checked: boolean;
  variations?: Modes[];
}

@Component({
  selector: 'app-template-add-dialog',
  templateUrl: './template-add-dialog.component.html',
  styleUrls: ['./template-add-dialog.component.scss'],
})
export class TemplateAddDialogComponent extends BaseComponent implements OnInit {
  @Select(state => state.connectors) connectors$: Observable<ConnectorsStateModel>;
  @Select(state => state.templates) templates$: Observable<TemplatesStateModel>;
  @Input() template: TemplateModel;
  @Input() isLoading: boolean = false;
  @Input() closeOnFalseyAction = true;
  @Input() editor: TemplateModel;
  @Output() action: Subject<boolean> = new Subject();
  @Output() newTemplate: Template;
  @Output() currentFile: File[] = [];
  @Output() updateCurrentFile: File[] = [];
  @Output() existedImages: string[] = [];
  @Input() actions?: AddDialogAction[] = [
    {
      primary: true,
      value: 'cancel',
      callback: () => this.action.next(true),
    },
    {
      primary: false,
      value: 'confirm',
      callback: () => this.action.next(false),
    },
  ];

  translationPathRoot = 'resources.templates.add.dialog';
  templateList: Template;
  templateId = v4();
  isSaving: boolean;
  data: DialogData;
  dialogTitle: string;
  previewImages: string[] = [];
  orderedFileNames: string[] = [];
  formGroup: FormGroup;

  rows: number;

  constructor(
    private dialogRef: MatDialogRef<TemplateAddDialogComponent>,
    private uploadService: FileUploadService,
    private httpErrorsService: HttpErrorsService,
    private store: Store,
    @Inject(MAT_DIALOG_DATA) private input
  ) {
    super();

    this.rows = 3;
    this.dialogTitle = input.title;
    this.currentFile = [];
    this.updateCurrentFile = [];
    this.actions = (input && input.actions) || this.actions;

    this.formGroup = new FormGroup({
      platformCtrl: new FormControl('', Validators.required),
      categoryCtrl: new FormControl('', Validators.required),
      connectorCtrl: new FormControl('', Validators.required),
      nameCtrl: new FormControl('', Validators.required),
      numberCtrl: new FormControl(1),
      urlCtrl: new FormControl('', Validators.required),
      descriptionCtrl: new FormControl('', Validators.required),
    });
  }

  ngOnInit() {
    this.isSaving = false;
    this.getConnectors({dispatch: () => {}});
    this.currentFile = [];
    this.updateCurrentFile = [];

    this.formGroup.get('numberCtrl').valueChanges.subscribe(value => {
      if (value < 1) {
        this.formGroup.get('numberCtrl').setValue(1);
      }
    });

    this.data = {
      name: '',
      description: '',
      number: 1,
      devices: [],
      modes: [],
      platformList: [],
      categoryList: [],
      connectorList: [],
    };

    if (this.dialogTitle === EDIT_TITLE) {
      const template = this.input.template;

      let url;
      if (template.url) {
        url = template.url;
      } else {
        switch (template.platform) {
          case 'dataStudio':
            url = 'https://lookerstudio.google.com/u/0/reporting/' + template.id;
            break;
          case 'sheetsDataStudio':
            url = 'https://lookerstudio.google.com/u/0/reporting/' + template.id;
            break;
          case 'sheets':
            url = 'https://docs.google.com/spreadsheets/d/' + template.id;
            break;
        }
      }
      this.data = {
        url: url,
        name: template.title,
        number: template.number,
        description: template.description,
        devices: [],
        modes: [],
        platformList: template.platform,
        categoryList: template.categories,
        connectorList: template.connectors,
      };

      this.orderedFileNames = template.screenshotNameOrderList;

      this.formGroup.get('platformCtrl').patchValue(template.platform);
      this.formGroup.get('categoryCtrl').patchValue(template.categories);
      this.formGroup.get('connectorCtrl').patchValue(template.connectors);
      this.formGroup.get('urlCtrl').patchValue(url);
      this.formGroup.get('numberCtrl').patchValue(template.number);
      this.formGroup.get('nameCtrl').patchValue(template.title);
      this.formGroup.get('descriptionCtrl').patchValue(template.description);

      this.rows = template.description.split('\n').length + 2;
      this.existedImages = [];
      this.devices = {
        name: 'Select All Devices',
        checked: template.devices.length == 2,
        variations: [
          {name: 'Desktop', checked: template.devices.includes('desktop')},
          {name: 'Mobile', checked: template.devices.includes('mobile')},
        ],
      };

      // devices data
      this.modes = {
        name: 'Select All Modes',
        checked: template.modes.length == 2,
        variations: [
          {name: 'Light', checked: template.modes.includes('light')},
          {name: 'Dark', checked: template.modes.includes('dark')},
        ],
      };

      this.existedImages = template.images.map(item => item.url);
    }

    this.action
      .pipe(
        takeWhile(() => this.closeOnFalseyAction),
        filter(value => !value),
        tap(() => this.dialogRef.close()),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();
  }

  // get destinationData via connectorProviders (Redux)
  getConnectors({dispatch}) {
    this.connectors$
      .pipe(catchError(e => dispatch(new DisplayError(this.httpErrorsService.translateError(e)))))
      .subscribe((data: ConnectorData) => {
        if ('collection' in data) {
          const connectorData = Object.values(data.collection).map(state => ({
            title: state.title,
            value: state.type,
            logoPath: state.logoPath,
          }));
          this.connectorList = [...connectorData];
        }
      });
  }

  // platform static data
  platforms = new FormControl('');
  platformList: any[] = [
    {name: 'Looker Studio', value: 'lookerStudio'},
    {name: 'Google Sheets', value: 'sheets'},
    {name: 'Google Sheets + Looker Studio', value: 'sheetsLookerStudio'},
    {name: 'Microsoft Excel', value: 'excel'},
  ];

  fileName = 'Add Screenshots';

  // category static data
  categories = new FormControl('');
  categoryList: any[] = [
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

  // connectors dynamic data
  connectors = new FormControl('');
  connectorList: any[] = [{title: '', value: '', logoPath: ''}];

  // devices data
  devices: Devices = {
    name: 'Select All Devices',
    checked: false,
    variations: [
      {name: 'Desktop', checked: false},
      {name: 'Mobile', checked: false},
    ],
  };

  // devices data
  modes: Modes = {
    name: 'Select All Modes',
    checked: false,
    variations: [
      {name: 'Light', checked: false},
      {name: 'Dark', checked: false},
    ],
  };

  // Select Device setting
  allDevicesComplete: boolean = false;

  updateAllDevicesComplete() {
    this.allDevicesComplete = this.devices.variations != null && this.devices.variations.every(t => t.checked);
  }

  someDevicesComplete(): boolean {
    if (this.devices.variations == null) {
      return false;
    }
    this.data.devices = this.devices.variations.filter(t => t.checked);
    return this.devices.variations.filter(t => t.checked).length > 0 && !this.allDevicesComplete;
  }

  setAllDevices(checked: boolean) {
    this.allDevicesComplete = checked;
    if (this.devices.variations !== null) {
      this.devices.variations.forEach(t => (t.checked = checked));
    }
  }

  // Select Mode setting
  allModesComplete: boolean = false;

  updateAllModesComplete() {
    this.allModesComplete = this.modes.variations != null && this.modes.variations.every(t => t.checked);
  }

  someModesComplete(): boolean {
    if (this.modes.variations == null) {
      return false;
    }
    this.data.modes = this.modes.variations.filter(t => t.checked);
    return this.modes.variations.filter(t => t.checked).length > 0 && !this.allModesComplete;
  }

  setAllModes(checked: boolean) {
    this.allModesComplete = checked;
    if (this.modes.variations !== null) {
      this.modes.variations.forEach(t => (t.checked = checked));
    }
  }

  // Close Dialog for add template
  onNoClick(): void {
    this.dialogRef.close();
  }

  drop(event: CdkDragDrop<string[]>) {
    if (this.dialogTitle === EDIT_TITLE) {
      moveItemInArray(this.existedImages, event.previousIndex, event.currentIndex);
      moveItemInArray(this.previewImages, event.previousIndex, event.currentIndex);
      moveItemInArray(this.currentFile, event.previousIndex, event.currentIndex);
      moveItemInArray(this.updateCurrentFile, event.previousIndex, event.currentIndex);

      this.updateOrderedFileNamesAfterDrop();
    } else {
      moveItemInArray(this.previewImages, event.previousIndex, event.currentIndex);
      moveItemInArray(this.currentFile, event.previousIndex, event.currentIndex);
      moveItemInArray(this.existedImages, event.previousIndex, event.currentIndex);
      moveItemInArray(this.updateCurrentFile, event.previousIndex, event.currentIndex);

      this.updateOrderedFileNames();
    }
  }

  selectFile(event: Event): void {
    try {
      const fileCounts = Object.keys((<HTMLInputElement>event.target).files).length;
      if ((<HTMLInputElement>event.target).files && fileCounts > 0) {
        const files: FileList = (<HTMLInputElement>event.target).files;
        for (const file of Array.from(files)) {
          this.currentFile.push(file);
          const reader = new FileReader();

          reader.onload = e => {
            this.previewImages.push(reader.result as string);
          };

          reader.readAsDataURL(file);
        }
        this.updateOrderedFileNames();
      }
    } catch (error) {
      this.store.dispatch(new DisplayError(error));
    }
  }

  updateOrderedFileNames() {
    this.orderedFileNames = this.currentFile.map(file => file.name);
  }

  updateOrderedFileNamesAfterDrop() {
    // Clear the existing orderedFileNames
    this.orderedFileNames = [];

    this.existedImages.forEach(url => {
      const decodedUrl = decodeURIComponent(url);
      // Assuming the URL format is "screenshots/{templateId}/{filename}?alt=media&token={token}"
      const matches = decodedUrl.match(/screenshots\/[^\/]+\/([^?]+)/);
      if (matches && matches.length > 1) {
        // The actual filename is in the first capturing group
        const filename = matches[1];
        this.orderedFileNames.push(filename);
      }
    });

    this.currentFile.forEach(file => {
      this.orderedFileNames.push(file.name);
    });
  }

  deletePreview(index: number) {
    try {
      this.previewImages = this.previewImages.filter((item, idx) => idx !== index);
      this.currentFile = this.currentFile.filter((item, idx) => idx !== index);
      this.updateCurrentFile = this.updateCurrentFile.filter((item, idx) => idx !== index);
    } catch (error) {
      this.store.dispatch(new DisplayError(error));
    }
  }

  deleteExistedImages(index: number) {
    try {
      this.uploadService.deleteFile(this.existedImages[index]);
      this.existedImages = this.existedImages.filter((item, idx) => idx !== index);
    } catch (error) {
      this.store.dispatch(new DisplayError(error));
    }
  }

  templateCanSave(): boolean {
    if (
      !this.formGroup.get('platformCtrl').value ||
      !this.formGroup.get('categoryCtrl').value ||
      !this.formGroup.get('connectorCtrl').value ||
      !this.formGroup.get('nameCtrl').value ||
      !this.formGroup.get('descriptionCtrl').value
    )
      return false;
    return true;
  }

  dispatch(val, data) {
    try {
      this.isSaving = true;
      this.newTemplate = {
        templateId: this.templateId,
        title: this.formGroup.get('nameCtrl').value,
        platform: this.formGroup.get('platformCtrl').value,
        categories: this.formGroup.get('categoryCtrl').value,
        connectors: this.formGroup.get('connectorCtrl').value,
        description: this.formGroup.get('descriptionCtrl').value,
        number: this.formGroup.get('numberCtrl').value,
        url: this.formGroup.get('urlCtrl').value,
        devices: data.devices.map(state => state.name.toLowerCase()),
        modes: data.modes.map(state => state.name.toLowerCase()),
        status: this.platforms.value === 'sheets' ? 'hidden' : 'active',
        icon: 'none',
        screenshotNameOrderList: this.orderedFileNames,
      } as Template;
      this.orderedFileNames = [];
      return val.callback ? val.callback() : null;
    } catch (error) {
      this.store.dispatch(new DisplayError(error));
    }
  }
}
