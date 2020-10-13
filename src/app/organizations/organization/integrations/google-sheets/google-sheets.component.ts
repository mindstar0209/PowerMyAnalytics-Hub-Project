import {Component, OnInit} from '@angular/core';
import {MatDialog} from '@angular/material/dialog';
import {ActivatedRoute, Router} from '@angular/router';
import {Select, Store} from '@ngxs/store';
import {Observable} from 'rxjs';
import {BaseComponent} from '@shared/components/base/base.component';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {OrganizationModel} from '../../../../../../shared/types/organization';
import {distinctUntilChanged, filter, first, map, takeUntil, tap} from 'rxjs/operators';
import {SheetsStateModel} from '@store/sheets/sheets.state';

@Component({
  selector: 'app-google-sheets',
  templateUrl: './google-sheets.component.html',
  styleUrls: ['./google-sheets.component.scss']
})
export class GoogleSheetsComponent extends BaseComponent implements OnInit {

  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.sheets) sheetsData$: Observable<SheetsStateModel>;

  constructor(private router: Router,
              private route: ActivatedRoute,
              private dialog: MatDialog,
              private store: Store) {
    super();
  }

  ngOnInit() {
    //this.onQueryParams();
  }

  /*
  private onQueryParams() {
    this.route.queryParams.pipe(
      map(params => params.importId || ('new-import' in params ? null : false)),
      distinctUntilChanged(),
      filter(importId => importId !== false),
      tap((importId) => this.openImportDialog(importId)),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }
  */
}
