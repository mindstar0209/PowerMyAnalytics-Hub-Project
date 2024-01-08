import {Injectable} from '@angular/core';
import {FileUpload, FileUploadService} from '../file-upload/file-upload.service';
import {Observable, forkJoin, from, map, of, switchMap} from 'rxjs';
import {AngularFireStorage} from '@angular/fire/compat/storage';

@Injectable({
  providedIn: 'root',
})
export class TemplateFileUploadService {
  constructor(private uploadService: FileUploadService, private storage: AngularFireStorage) {}

  uploadFiles(files: File[], templateId: string): Observable<any> {
    const path = templateId;
    if (templateId.length > 0 && files.length > 0) {
      return forkJoin(
        files.map(file => {
          const uploadPromise = this.uploadService.addFile(new FileUpload(file), templateId);
          return from(uploadPromise).pipe(
            switchMap(refs => this.storage.storage.ref(`/screenshots/${path + '/' + file.name}`).getDownloadURL()),
            map(url => ({
              file,
              url,
            }))
          );
        })
      );
    }
    return of([]);
  }
}
