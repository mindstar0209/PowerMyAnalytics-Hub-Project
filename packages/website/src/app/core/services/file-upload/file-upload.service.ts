import {Injectable} from '@angular/core';
import {AngularFireDatabase, AngularFireList} from '@angular/fire/compat/database';
import {AngularFireStorage} from '@angular/fire/compat/storage';

import {Observable} from 'rxjs';
import {finalize} from 'rxjs/operators';

export class FileUpload {
  key!: string;
  name!: string;
  url!: string;
  file: File;

  constructor(file: File) {
    this.file = file;
  }
}

@Injectable({
  providedIn: 'root',
})
export class FileUploadService {
  private basePath = `/screenshots/`;

  constructor(private db: AngularFireDatabase, private storage: AngularFireStorage) {}

  addFile(fileUpload: FileUpload, folderName: string): Promise<FileUpload> {
    return new Promise((resolve, reject) => {
      const filePath = `${this.basePath + folderName}/${fileUpload.file.name}`;
      // console.log("filePath - ",filePath);
      const storageRef = this.storage.ref(filePath);
      const uploadTask = this.storage.upload(filePath, fileUpload.file);

      uploadTask
        .snapshotChanges()
        .pipe(
          finalize(async () => {
            try {
              await storageRef.getDownloadURL().subscribe(downloadURL => {
                fileUpload.url = downloadURL;
                fileUpload.name = fileUpload.file.name;
              });
              resolve(fileUpload);
            } catch (error) {
              reject(error);
            }
          })
        )
        .subscribe();
    });
  }

  getFiles(numberItems: number): AngularFireList<FileUpload> {
    return this.db.list(this.basePath, ref => ref.limitToLast(numberItems));
  }

  deleteFiles(folderString: string): void {
    const storageRef = this.storage.ref(`${this.basePath + folderString}`);
    let flag: boolean;

    storageRef
      .listAll()
      .toPromise()
      .then(result => {
        result.items.forEach(itemRef => {
          itemRef
            .delete()
            .then(() => true)
            .catch(err => console.log(err));
        });
      })
      .catch(err => console.log(err));
  }

  deleteFile(filePath: string): Promise<void> {
    const fileRef = this.storage.refFromURL(filePath);
    return fileRef.delete().toPromise();
  }
}
