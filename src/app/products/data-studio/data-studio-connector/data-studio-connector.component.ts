import {Component, OnInit} from '@angular/core';
import {Select} from '@ngxs/store';
import {Observable} from 'rxjs';
import {ConnectorsStateModel} from '@store/connectors/connectors.state';
import {ActivatedRoute, Router} from '@angular/router';
import {BaseComponent} from '@shared/components/base/base.component';
import {filter, takeUntil, tap} from 'rxjs/operators';
import {AngularFireStorage} from '@angular/fire/storage';

interface TemplateImage {
  ref: any;
  number: number;
  title: string;
  metadata?: any;
  src?: string;
}

@Component({
  selector: 'app-data-studio-connector',
  templateUrl: './data-studio-connector.component.html',
  styleUrls: ['./data-studio-connector.component.scss']
})
export class DataStudioConnectorComponent extends BaseComponent implements OnInit {
  @Select(state => state.connectors) connectorsState$: Observable<ConnectorsStateModel>;

  type = this.route.snapshot.paramMap.get('type');

  files: TemplateImage[];

  constructor(private route: ActivatedRoute, private router: Router, private storage: AngularFireStorage) {
    super();
  }

  ngOnInit() {
    this.connectorsState$.pipe(
      filter(c => c.isInitialized),
      filter(c => !(this.type in c.entities)),
      tap(() => {
        console.error('Unrecognized type', this.type);
        this.router.navigate(['products', 'data-studio']);
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();

    this.downloadScreenshots();
  }

  async tabChanged(e: { index: number }) {
    const file = this.files[e.index];
    if (!file.src) {
      file.src = await file.ref.getDownloadURL();
    }
  }

  async downloadScreenshots() {
    const ref = this.storage.storage.ref('screenshots/' + this.type);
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
