import {Component, OnInit} from '@angular/core';
import {Select} from '@ngxs/store';
import {Observable} from 'rxjs';
import {ConnectorsStateModel} from '@store/connectors/connectors.state';
import {ActivatedRoute, Router} from '@angular/router';
import {BaseComponent} from '@shared/components/base/base.component';
import {filter, takeUntil, tap} from 'rxjs/operators';
import {AngularFireStorage} from '@angular/fire/storage';



@Component({
  selector: 'app-data-studio-connector',
  templateUrl: './data-studio-connector.component.html',
  styleUrls: ['./data-studio-connector.component.scss']
})
export class DataStudioConnectorComponent extends BaseComponent implements OnInit {
  @Select(state => state.connectors) connectorsState$: Observable<ConnectorsStateModel>;

  type = this.route.snapshot.paramMap.get('type');

  constructor(private route: ActivatedRoute, private router: Router) {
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
  }

}
