import {Component, OnInit} from '@angular/core';
import {MatDialog} from '@angular/material/dialog';
import {ActivatedRoute, Router} from '@angular/router';
import {Select, Store} from '@ngxs/store';
import {BaseComponent} from '@shared/components/base/base.component';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {Observable} from 'rxjs';
import {OrganizationModel} from '../../../../../../shared/types/organization';
import {GoogleAnalyticsStateModel} from '@store/google-analytics/google-analytics.state';
import {distinctUntilChanged, filter, first, map, takeUntil, tap} from 'rxjs/operators';
import {ImportDialogComponent} from './components/import-dialog/import-dialog.component';
import {OpenOAuthWindow} from '@store/providers/providers.actions';

@Component({
  selector: 'app-google-analytics',
  templateUrl: './google-analytics.component.html',
  styleUrls: ['./google-analytics.component.scss']
})
export class GoogleAnalyticsComponent extends BaseComponent implements OnInit {

  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.googleAnalytics) googleAnalytics$: Observable<GoogleAnalyticsStateModel>;

  constructor(private router: Router,
              private route: ActivatedRoute,
              private dialog: MatDialog,
              private store: Store) {
    super();
  }

  ngOnInit() {
    this.onQueryParams();
    this.onNoImports();
  }

  addGoogleAccount() {
    const organizationId = this.store.snapshot().organizations.selectedId;
    this.store.dispatch(new OpenOAuthWindow('google', organizationId));
  }

  private onNoImports() {
    this.googleAnalytics$.pipe(
      filter(ga => ga.isAccountsInitialized && ga.isImportsInitialized),
      first(),
      filter(ga => ga.accounts.length > 0 && ga.imports.length === 0),
      tap(this.addImportDialog.bind(this)),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }

  addImportDialog() {
    return this.router.navigate([], {queryParams: {'new-import': ''}, queryParamsHandling: 'merge'});
  }


  private onQueryParams() {
    this.route.queryParams.pipe(
      map(params => params.importId || ('new-import' in params ? null : false)),
      distinctUntilChanged(),
      filter(importId => importId !== false),
      tap((importId) => this.openImportDialog(importId)),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }

  private openImportDialog(importId?: string) {
    const dialogRef = this.dialog.open(ImportDialogComponent, {
      data: {importId},
      panelClass: ['import-dialog', 'main-dialog']
    });

    dialogRef.afterClosed().pipe(
      tap(() => this.router.navigate([])),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }
}
