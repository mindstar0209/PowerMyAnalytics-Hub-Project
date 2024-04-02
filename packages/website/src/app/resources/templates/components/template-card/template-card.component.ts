import {Component, Input} from '@angular/core';
import {TemplateImage, TemplateModel} from '@pma/shared/types/template';
import {ConnectorsStateModel} from '@core/store/connectors/connectors.state';
import {Observable, filter, switchMap, tap, forkJoin, from, map, of} from 'rxjs';
import {Select, Store} from '@ngxs/store';
import {MatDialog} from '@angular/material/dialog';
import {TranslocoService} from '@ngneat/transloco';
import {MatSnackBar} from '@angular/material/snack-bar';
import {FileUpload, FileUploadService} from '@core/services/file-upload/file-upload.service';
import {ConfirmDialogComponent} from '@shared/components/confirm-dialog/confirm-dialog.component';
import {RemoveTemplate, UpdateTemplate} from '@core/store/templates/templates.actions';
import {TemplateDialogComponent} from '../template-dialog/template-dialog.component';
import {TemplateAddDialogComponent} from '../template-add-dialog/template-add-dialog.component';
import {AngularFireStorage} from '@angular/fire/compat/storage';

@Component({
  selector: 'app-template-card',
  templateUrl: './template-card.component.html',
  styleUrls: ['./template-card.component.scss'],
})
export class TemplateCardComponent {
  @Select(state => state.connectors) connectors$: Observable<ConnectorsStateModel>;

  constructor(
    private dialog: MatDialog,
    private transloco: TranslocoService,
    private snackBar: MatSnackBar,
    private uploadService: FileUploadService,
    private store: Store,
    private storage: AngularFireStorage
  ) {}

  @Input() template: TemplateModel;
  templateImages: TemplateImage[] = [];
  @Input() parent;
  @Input() isAdmin: boolean = false;

  deleteTemplate() {
    const dialogTitle = this.transloco.translate('resources.templates.templateDeleteConfirm', {
      name: this.template.title,
    });
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title: dialogTitle, content: ''}});

    dialogRef.componentInstance.action
      .pipe(
        filter(Boolean),
        tap(() => (dialogRef.componentInstance.isLoading = true)),
        switchMap(() => this.store.dispatch(new RemoveTemplate(this.template.id))),
        tap(() => {
          this.uploadService.deleteFiles(this.template.id);
        }),
        tap(() => {
          dialogRef.close();
          const messsageNotify = this.transloco.translate('resources.templates.templateDeleteDone');
          this.snackBar.open(messsageNotify, null, {duration: 3000});
        }),
        tap(() => dialogRef.close())
      )
      .subscribe();
  }

  openTemplate(template: TemplateModel) {
    // Show template dialog
    this.dialog.open(TemplateDialogComponent, {
      data: {template},
      panelClass: ['template-dialog'],
      maxWidth: '100vw', // This must be applied directly, not via class template-dialog
    });
  }

  editTemplate(template: TemplateModel) {
    const dialogRef = this.dialog.open(TemplateAddDialogComponent, {
      data: {
        template,
        title: 'editTitle',
      },
      minWidth: '450px',
      width: '50%',
      disableClose: true,
    });

    dialogRef.componentInstance.action
      .pipe(
        filter(Boolean),
        tap(() => {
          dialogRef.componentInstance.isLoading = true;
        }),
        switchMap(() =>
          this.store.dispatch(new UpdateTemplate(this.template.id, dialogRef.componentInstance.newTemplate))
        ),
        tap(() => {
          const urls: string[] = dialogRef.componentInstance.existedImages || [];
          if (urls.length != this.template.images.length) {
            const deleteUrls: string[] = this.template.images
              .map(item => item.url)
              .filter(item => !urls.includes(item));
            this.parent.deleteImages(deleteUrls, this.template.id);
          }
        }),
        switchMap(() => {
          const files: File[] = dialogRef.componentInstance.currentFile || [];
          const path = this.template.id;
          if (files.length > 0) {
            return forkJoin(
              files.map(file => {
                const uploadPromise = this.uploadService.addFile(new FileUpload(file), this.template.id);
                return from(uploadPromise).pipe(
                  switchMap(refs =>
                    this.storage.storage.ref(`/screenshots/${path + '/' + file.name}`).getDownloadURL()
                  ),
                  map(url => ({
                    file,
                    url,
                  }))
                );
              })
            );
          }
          return of([]);
        }),
        tap(results => {
          results.forEach(({file, url}) => {
            this.templateImages.push({
              templateId: this.template.id,
              ref: url,
              url: url,
              number: Number(file.name.split('.')[0]),
              title: file.name.replace('.png', ''),
            });
          });

          if (results.length > 0) {
            this.parent.addImages(this.templateImages);
          }
        }),
        tap(() => {
          dialogRef.close();
          const messsageNotify = this.transloco.translate('resources.templates.add.dialog.templateUpdated');
          this.snackBar.open(messsageNotify, null, {duration: 3000});
        }),
        tap(() => dialogRef.close())
      )
      .subscribe();
  }
}
