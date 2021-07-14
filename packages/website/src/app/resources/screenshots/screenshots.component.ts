import {Component, OnInit} from '@angular/core';
import {AngularFireStorage} from '@angular/fire/storage';
import {BaseComponent} from '@shared/components/base/base.component';
import {Select} from '@ngxs/store';
import {BehaviorSubject, Observable} from 'rxjs';
import {filter, map, takeUntil, tap} from 'rxjs/operators';
import {ConnectorsStateModel} from '@store/connectors/connectors.state';
import {ConnectorModel} from '@pma/shared/types/connector/connector.model';
import { ThrowStmt } from '@angular/compiler';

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
  @Select(state => state.connectors) connectors$: Observable<ConnectorsStateModel>;

  connectorsFiltered: ConnectorModel[] = [];
  connector: BehaviorSubject<string>;

  type: string;
  pathPrefix = 'screenshots/';
  path: string;
  urlDataStudio: string;
  files: TemplateImage[];

  constructor(private storage: AngularFireStorage) {
    super();

    // Initialize with Facebook Ads
    this.type = 'facebook_ads';
    this.path = this.pathPrefix + this.type;
    this.urlDataStudio = 'https://datastudio.google.com/u/0/reporting/1_1WFpUTztv2htNs2li_h0WeWbELL90HK';
    this.connector = new BehaviorSubject<string>(this.type);
  }

  ngOnInit(): void {
    this.connectors$.pipe(
      filter(state => state && state.isInitialized),
      map(state => state.collection),
      tap((connectors: ConnectorModel[]) => {
        // console.log('Connectors:', connectors);
        this.connectorsFiltered = connectors.filter(c => c.provider !== 'google' || c.type === 'google_ads' || c.type === 'google_mybusiness');
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();

    this.connector.pipe(
      tap((connector: string) => {
        // console.log('Selected connector:', connector);
        this.type = connector;
        this.path = this.pathPrefix + this.type;

        const connectorModel = this.connectorsFiltered.find(c => c.type === this.type);
        if (connectorModel) {
          this.urlDataStudio = connectorModel.integrations.dataStudioTemplate;
        }

        this.getScreenshots();
      })
    ).subscribe();
  }

  async getScreenshots() {
    this.files = null;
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
      };
    }));
    this.files.sort((a, b) => a.number > b.number ? 1 : -1);
    this.tabChanged({index: 0});
  }

  openTemplate(url: string) {
    window.open(url, '_blank');
  }
}
