import {Component, OnInit} from '@angular/core';
import {Select, Store} from '@ngxs/store';
import {Observable} from 'rxjs';
import {distinctUntilChanged, filter, map, takeUntil, tap} from 'rxjs/operators';
import {BaseComponent} from '@shared/components/base/base.component';
import {GetCustomerTransaction, ListCustomerTransactions} from '@store/organizations/organizations.actions';
import {OrganizationsState, OrganizationTransactionsStateModel} from '@store/organizations/organizations.state';
import {ZohoCustomerTransaction} from '@pma/shared/interfaces/zoho-subscriptions.interface';
import {MatTableDataSource} from '@angular/material/table';
import {DomSanitizer} from '@angular/platform-browser';
import {ActivatedRoute, Router} from '@angular/router';
import {MatDialog} from '@angular/material/dialog';
import {TransactionDialogComponent} from './components/transaction-dialog/transaction-dialog.component';
import {OrganizationModel} from '@pma/shared/types/organization';

@Component({
  selector: 'app-billing-invoices',
  templateUrl: './billing-invoices.component.html',
  styleUrls: ['./billing-invoices.component.scss'],
})
export class BillingInvoicesComponent extends BaseComponent implements OnInit {
  // @Select(state => state.organizations.invoices) invoices$: Observable<OrganizationsInvoicesStateModel>;
  @Select(state => state.organizations.transactions) transactions$: Observable<OrganizationTransactionsStateModel>;
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;

  organizationId: string;

  // Subscription invoices are superceded by customer transactions
  // dataSource: MatTableDataSource<ZohoInvoice>;
  // displayedColumns: string[] = ['invoice_date', 'number', 'status', 'total', 'actions'];

  // Customer transactions, filtered by transaction type
  filters: any[] = [
    {name: 'All types', value: 'all'},
    {name: 'Invoice', value: 'invoice'},
    {name: 'Payment', value: 'payment'},
    {name: 'Credit', value: 'credit'},
    {name: 'Refund', value: 'refund'},
  ];
  filterValue = 'all';
  filterName = 'All types';

  transactions: ZohoCustomerTransaction[] = [];
  dataSource: MatTableDataSource<ZohoCustomerTransaction>;
  displayedColumns: string[] = ['date', 'type', 'reference_id', 'status', 'amount', 'actions'];

  constructor(
    private store: Store,
    private router: Router,
    private route: ActivatedRoute,
    private dialog: MatDialog,
    private sanitizer: DomSanitizer
  ) {
    super();
  }

  ngOnInit() {
    // Subscription invoices are superceded by customer transactions
    /*
    this.store.dispatch(ListOrganizationInvoices);

    this.invoices$.pipe(
      distinctUntilChanged(),
      filter(Boolean),
      tap((organizationInvoices: OrganizationsInvoicesStateModel) => {
        if (organizationInvoices.list) {
          console.log('Invoices:', organizationInvoices);
          this.dataSource = new MatTableDataSource(organizationInvoices.list);
        }
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();

    // Invoice detail URL
    this.invoices$.pipe(
      map(invoices => invoices.currentInvoiceUrl),
      distinctUntilChanged(),
      filter(Boolean),
      map((url: string) => this.sanitizer.bypassSecurityTrustResourceUrl(url + '&embedded=true'))
      tap((urlSanitized: string) => {
        this.openTransactionDialog(urlSanitized);
      })
    ).subscribe();
    */

    // Transactions list
    this.organization$
      .pipe(
        filter(Boolean),
        distinctUntilChanged(),
        tap((organization: OrganizationModel) => {
          this.organizationId = organization.id;
          this.store.dispatch(new ListCustomerTransactions(this.organizationId));
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    this.transactions$
      .pipe(
        distinctUntilChanged(),
        filter(Boolean),
        tap((transactions: OrganizationTransactionsStateModel) => {
          if (transactions.list) {
            this.transactions = transactions.list;
            this.filterTransactions(this.filterValue);
          }
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    // Transaction detail URL
    this.transactions$
      .pipe(
        map(transactions => transactions.currentInvoiceUrl),
        distinctUntilChanged(),
        filter(Boolean),
        map((url: string) => this.sanitizer.bypassSecurityTrustResourceUrl(url + '&embedded=true')),
        tap((urlSanitized: string) => {
          this.openTransactionDialog(urlSanitized);
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    this.onQueryParams();
  }

  filterTransactions(transactionType: string) {
    this.setFilter(transactionType);
    const transactionsData =
      transactionType !== 'all' ? this.transactions.filter(t => t.type === transactionType) : this.transactions;
    this.dataSource = new MatTableDataSource(transactionsData);
  }

  setFilter(transactionType: string) {
    this.filterValue = transactionType;
    this.filterName = this.filters.find(f => f.value === this.filterValue).name;
  }

  getTransaction(transactionId: string, transactionType: string) {
    // this.store.dispatch(new GetOrganizationInvoice(this.transactionId));
    this.store.dispatch(new GetCustomerTransaction(this.organizationId, transactionId, transactionType));
  }

  private onQueryParams() {
    this.route.queryParams
      .pipe(
        distinctUntilChanged(),
        filter(Boolean),
        filter((params: any) => params.transactionId && params.transactionType),
        tap(params => {
          this.getTransaction(params.transactionId, params.transactionType);
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();
  }

  private openTransactionDialog(urlSanitized: string) {
    const dialogRef = this.dialog.open(TransactionDialogComponent, {
      data: {urlSanitized},
      panelClass: ['main-dialog'],
    });

    dialogRef
      .afterClosed()
      .pipe(
        tap(() => this.router.navigate([])),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();
  }

  canViewTransaction(transaction: ZohoCustomerTransaction) {
    if (transaction.type === 'refund') {
      return false;
    }

    if (transaction.type === 'payment' && transaction.status === 'failure') {
      return false;
    }

    return true;
  }
}
