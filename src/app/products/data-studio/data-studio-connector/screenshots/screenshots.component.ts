import {Component, Input, OnInit} from '@angular/core';
import {Select} from '@ngxs/store';
import {Observable} from 'rxjs';
import {ConnectorsStateModel} from '@store/connectors/connectors.state';
import {ActivatedRoute, Router} from '@angular/router';
import {AngularFireStorage} from '@angular/fire/storage';
import {filter, takeUntil, tap} from 'rxjs/operators';
import {BaseComponent} from '@shared/components/base/base.component';

interface TemplateImage {
  ref: any;
  number: number;
  title: string;
  metadata?: any;
  src?: string;
}

@Component({
  selector: 'app-screenshots',
  templateUrl: './screenshots.component.html',
  styleUrls: ['./screenshots.component.scss']
})
export class ScreenshotsComponent extends BaseComponent implements OnInit {
  @Input() path: string;

  files: TemplateImage[];

  constructor(private storage: AngularFireStorage) {
    super();
  }

  async ngOnInit() {
    await this.downloadScreenshots();
  }

  async tabChanged(e: { index: number }) {
    const file = this.files[e.index];
    if (!file.src) {
      file.src = await file.ref.getDownloadURL();
    }
  }

  async downloadScreenshots() {
    const ref = this.storage.storage.ref(this.path);
    const list = await ref.list();
    this.files = await Promise.all(list.items.map(async item => {
      return {
        ref: item,
        number: Number(item.name.split('.')[0]),
        title: item.name.replace('.png', '')
      }
    }));
    this.files.sort((a, b) => a.number > b.number ? 1 : -1);
    this.tabChanged({index: 0});
  }
}
