import {Component, HostBinding, OnInit, ViewChild} from '@angular/core';
import {MatDialog, MatDialogRef} from '@angular/material/dialog';
import {distinctUntilChanged, filter, first, map, tap} from 'rxjs/operators';
import {ActivatedRoute, NavigationEnd, Params, Router} from '@angular/router';
import {ResetLogs, StreamLogs} from '@store/logs/logs.actions';
import {LogsDialogComponent} from './components/logs-dialog/logs-dialog.component';
import {Select, Store} from '@ngxs/store';
import {combineLatest, Observable, of } from 'rxjs';
import {MatProgressSpinner, MatSpinner} from '@angular/material/progress-spinner';
import {PromptDialogComponent} from '@shared/components/prompt-dialog/prompt-dialog.component';
import {ResetError, SetIframe} from '@store/app/app.actions';
import {MatSnackBar} from '@angular/material/snack-bar';
import {RedirectAfterSignIn} from '@store/auth/auth.actions';
import {BreakpointObserver} from '@angular/cdk/layout';
import {MatDrawerToggleResult, MatSidenav} from '@angular/material/sidenav';

const SMALL_WIDTH_BREAKPOINT = 992; // This breakpoint values needs to stay in sync with the related Sass variable in src/styles/_constants.scss.

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent implements OnInit {
  title = 'pma';

  @HostBinding('class') routeClass = '';

  @Select(state => state.app.isLoading) isLoading$: Observable<boolean>;
  @Select(state => state.app.isIframe) isIframe$: Observable<boolean>;
  @Select(state => state.app.error) error$: Observable<string>;
  @Select(state => state.auth) auth$: Observable<any>;
  @Select(state => Boolean(state.auth.isInitialized && !state.auth.isLoggedIn)) isLoggedOut$: Observable<boolean>;

  loaderDialog: MatDialogRef<MatProgressSpinner>;

  @ViewChild(MatSidenav) sidenav!: MatSidenav;
  isSidenavOpen = false;
  isScreenSmall$: Observable<boolean>;
  params: Observable<Params> | undefined;
  isLoginRoute = false;

  constructor(private router: Router,
              private route: ActivatedRoute,
              private activatedRoute: ActivatedRoute,
              private snackBar: MatSnackBar,
              private dialog: MatDialog,
              private store: Store,
              private breakpoints: BreakpointObserver) {

    (window as any).store = this.store.select(state => state);

    // Detect small screen
    this.isScreenSmall$ = breakpoints.observe(`(max-width: ${SMALL_WIDTH_BREAKPOINT}px)`)
      .pipe(map(breakpoint => breakpoint.matches));
  }

  ngOnInit() {
    this.manageLogsDialog();
    this.manageLoading();
    this.manageAppErrors();
    this.manageAfterLoginRedirect();
    this.manageRouteClass();
    this.manageRouteIframe();

    // Combine params from all of the path into a single object.
    this.params = combineLatest(
      this.activatedRoute.pathFromRoot.map(route => route.params), Object.assign);

    // Detect login page
    this.router.events.subscribe((e) => {
      if (e instanceof NavigationEnd) {
        // console.log('Route:', e.url);
        this.isLoginRoute = e.url === '/' || e.url === '/trial';
      }
    });
  }

  toggleSidenav(sidenav: MatSidenav): Promise<MatDrawerToggleResult> {
    // console.log('toggleSidenav:', sidenav);
    return sidenav.toggle();
  }

  sidenavOpenChanged(isOpen: boolean) {
    // console.log('sidenavOpenChanged', isOpen);
    this.isSidenavOpen = isOpen;
  }

  manageRouteClass() {
    this.router.events.subscribe(val => {
      this.routeClass = window.location.pathname.replace(/\//, '_');
    });
  }

  manageRouteIframe() {
    // Allow iframing of hub content by removing header and footer
    this.route.queryParams.subscribe(params => {
      if (params.iframe) {
        this.store.dispatch(SetIframe);
      }
    });
  }

  manageLoading() {
    this.isLoading$.pipe(
      filter(isLoading => isLoading || Boolean(this.loaderDialog)),
      tap(isLoading => {
        if (isLoading) {
          this.loaderDialog = this.dialog.open(MatSpinner, {panelClass: 'app-loader-dialog'});
        } else {
          this.loaderDialog.close();
          delete this.loaderDialog;
        }
      })
    ).subscribe();
  }

  manageLogsDialog() {
    this.route.queryParams.pipe(
      map(params => params.logs),
      distinctUntilChanged(),
      filter(Boolean),
      tap((logs: string) => this.openLogsDialog(logs)),
    ).subscribe();
  }

  manageAppErrors() {
    this.error$.pipe(
      filter(Boolean),
      tap((error: string) => {
        this.store.dispatch(new ResetError());

        this.dialog.open(PromptDialogComponent, {
          panelClass: 'app-error-dialog',
          data: {
            title: 'error',
            content: error
          }
        });

        return of(error);
      })
    ).subscribe();
  }

  manageAfterLoginRedirect() {
    if (sessionStorage.getItem('afterLogin')) {
      this.store.dispatch(RedirectAfterSignIn);
    }
  }

  openLogsDialog(entityPath: string) {
    // Stream all logs for entity
    this.store.dispatch(new StreamLogs(entityPath));

    // Open Dialog
    const dialogRef = this.dialog.open(LogsDialogComponent, {panelClass: ['main-dialog', 'logs-dialog']});

    // After Dialog closes, stop streaming
    dialogRef.afterClosed().pipe(
      first(),
      tap(() => this.store.dispatch(new ResetLogs())),
      tap(() => {
        const params = {...this.route.snapshot.queryParams};
        delete params.logs;

        this.router.navigate([], {queryParams: params});
      })
    ).subscribe();
  }

}
