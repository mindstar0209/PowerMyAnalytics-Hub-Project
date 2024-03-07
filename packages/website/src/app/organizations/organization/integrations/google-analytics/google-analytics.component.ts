import {Component, OnInit} from '@angular/core';
import {MatDialog, MatDialogRef} from '@angular/material/dialog';
import {ActivatedRoute, Router} from '@angular/router';
import {Select, Store} from '@ngxs/store';
import {BaseComponent} from '@shared/components/base/base.component';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {Observable} from 'rxjs';
import {OrganizationModel} from '@pma/shared/types/organization';
import {GoogleAnalyticsStateModel} from '@store/google-analytics/google-analytics.state';
import {distinctUntilChanged, filter, first, map, takeUntil, tap} from 'rxjs/operators';
import {ImportDialogComponent} from './components/import-dialog/import-dialog.component';
import {OpenOAuthWindow} from '@store/providers/providers.actions';
import {GoogleAnalyticsImportModel} from '@pma/shared/types/import';
import {ProgressComponent} from 'src/app/components/progress/progress.component';

@Component({
  selector: 'app-google-analytics',
  templateUrl: './google-analytics.component.html',
  styleUrls: ['./google-analytics.component.scss'],
})
export class GoogleAnalyticsComponent extends BaseComponent implements OnInit {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.googleAnalytics) googleAnalytics$: Observable<GoogleAnalyticsStateModel>;

  loaderDialog: MatDialogRef<ProgressComponent>;

  imports: GoogleAnalyticsImportModel[] = [];
  importsFiltered: GoogleAnalyticsImportModel[] = [];
  filterSearch = '';

  constructor(private router: Router, private route: ActivatedRoute, private dialog: MatDialog, private store: Store) {
    super();
  }

  ngOnInit() {
    this.onQueryParams();
    this.onNoImports();

    // Get imports for filtering
    this.googleAnalytics$
      .pipe(
        filter((state: GoogleAnalyticsStateModel) => state && state.isImportsInitialized),
        tap((state: GoogleAnalyticsStateModel) => {
          if (!state.isAccountsInitialized || !state.isImportsInitialized) {
            this.showLoaderDialog();
          } else {
            this.closeLoaderDialog();
          }

          if (state.isImportsInitialized) {
            this.imports = state.imports;
            this.filterImports();
          }
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();
  }

  private showLoaderDialog() {
    // Only open the dialog if it's not already opened.
    if (!this.loaderDialog || !this.loaderDialog.componentInstance) {
      this.loaderDialog = this.dialog.open(ProgressComponent, {
        disableClose: true,
        panelClass: 'custom-loading-dialog',
      });
      setTimeout(() => {
        if (this.loaderDialog) {
          this.loaderDialog.close();
        }
      }, 5000);
    }
  }

  private closeLoaderDialog() {
    if (this.loaderDialog) {
      this.loaderDialog.close();
    }
  }

  filterImports() {
    // Filter imports on search string
    if (this.filterSearch === '') {
      this.importsFiltered = this.imports;
    } else {
      const filterSearchClean = this.filterSearch.toLowerCase();

      this.importsFiltered = this.imports.filter(imp =>
        [imp.connector.type, imp.gaData.webPropertyName || '', imp.gaData.profileName || ''].some(
          s => s.toLowerCase().indexOf(filterSearchClean) > -1
        )
      );
    }
  }

  addGoogleAccount() {
    const organizationId = this.store.snapshot().organizations.selectedId;
    this.store.dispatch(new OpenOAuthWindow('google', organizationId));
  }

  addImportDialog() {
    return this.router.navigate([], {queryParams: {'new-import': ''}, queryParamsHandling: 'merge'});
  }

  private onNoImports() {
    this.googleAnalytics$
      .pipe(
        filter(ga => ga.isAccountsInitialized && ga.isImportsInitialized),
        first(),
        filter(ga => ga.accounts.length > 0 && ga.imports.length === 0),
        tap(this.addImportDialog.bind(this)),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();
  }

  private onQueryParams() {
    this.route.queryParams
      .pipe(
        map(params => params.importId || ('new-import' in params ? null : false)),
        distinctUntilChanged(),
        filter(importId => importId !== false),
        tap(importId => this.openImportDialog(importId)),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();
  }

  private openImportDialog(importId?: string) {
    const dialogRef = this.dialog.open(ImportDialogComponent, {
      data: {importId},
      panelClass: ['import-dialog', 'main-dialog'],
    });

    dialogRef
      .afterClosed()
      .pipe(
        tap(() => this.router.navigate([])),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();
  }
}
