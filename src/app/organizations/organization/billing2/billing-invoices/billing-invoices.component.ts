import {Component, OnInit} from '@angular/core';
import {Select, Store} from '@ngxs/store';
import {Observable} from 'rxjs';
import {distinctUntilChanged, filter, map, tap, takeUntil} from 'rxjs/operators';
import {BaseComponent} from '@shared/components/base/base.component';
import {GetOrganizationInvoice, ListOrganizationInvoices, ListCustomerTransactions, GetCustomerTransaction} from '@store/organizations/organizations.actions';
import {OrganizationsInvoicesStateModel, OrganizationTransactionsStateModel} from '@store/organizations/organizations.state';
import {ZohoCustomerTransaction, ZohoInvoice} from '@sharedRoot/interfaces/zoho-subscriptions.interface';
import {MatTableDataSource} from '@angular/material/table';
import {DomSanitizer, SafeUrl} from '@angular/platform-browser';
import {ActivatedRoute, Router} from '@angular/router';

@Component({
  selector: 'app-billing-invoices',
  templateUrl: './billing-invoices.component.html',
  styleUrls: ['./billing-invoices.component.scss']
})
export class BillingInvoicesComponent extends BaseComponent implements OnInit {
  // @Select(state => state.organizations.invoices) invoices$: Observable<OrganizationsInvoicesStateModel>;
  @Select(state => state.organizations.transactions) transactions$: Observable<OrganizationTransactionsStateModel>;

  // Subscription invoices (superceded by customer transactions, but keep this for now)
  // dataSource: MatTableDataSource<ZohoInvoice>;
  // displayedColumns: string[] = ['invoice_date', 'number', 'status', 'total', 'actions'];

  // Customer transactions: type in ['invoice', 'credit']
  dataSource: MatTableDataSource<ZohoCustomerTransaction>;
  displayedColumns: string[] = ['date', 'type', 'reference_id', 'status', 'amount', 'actions'];

  isGetTransaction = false;
  isDetail = false;
  transactionId: string;
  transactionType: string;
  sanitizedInvoiceUrl$: Observable<SafeUrl>;

  constructor(private store: Store,
              private router: Router,
              private route: ActivatedRoute,
              private sanitizer: DomSanitizer) {
    super();
  }

  ngOnInit() {
    // Allow direct router link to transaction detail PDF

    this.route.params.subscribe(params => {
      const paramTransactionId = 'transactionId';
      const paramTransactionType = 'transactionType';
      const transactionIdRoute = params[paramTransactionId];
      const transactionTypeRoute = params[paramTransactionType];
      console.log('Transaction route:', transactionIdRoute, transactionTypeRoute);

      if (transactionIdRoute === '0') {
        // List of transacions

        this.isGetTransaction = false;
        this.isDetail = false;
      } else if (transactionIdRoute !== this.transactionId) {
        // Transaction detail

        this.transactionId = transactionIdRoute;
        this.transactionType = transactionTypeRoute;

        if (this.dataSource) {
          this.getTransaction();
          this.isGetTransaction = false;
        } else {
          this.isGetTransaction = true;
        }
      }
    });

    // Invoices list
    /*
    this.store.dispatch(ListOrganizationInvoices);

    this.invoices$.pipe(
      distinctUntilChanged(),
      filter(Boolean),
      tap((organizationInvoices: OrganizationsInvoicesStateModel) => {
        if (organizationInvoices.list) {
          console.log('Invoices:', organizationInvoices);
          this.dataSource = new MatTableDataSource(organizationInvoices.list);

          if (this.isGetTransaction) {
            this.isGetTransaction = false;
            this.getTransaction();
          }
        }
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();

    // Invoice detail URL

    this.sanitizedInvoiceUrl$ = this.invoices$.pipe(
      map(invoices => invoices.currentInvoiceUrl),
      distinctUntilChanged(),
      filter(Boolean),
      map((url: string) => this.sanitizer.bypassSecurityTrustResourceUrl(url + '&embedded=true'))
    );
    */

    // Transactions list

    this.store.dispatch(ListCustomerTransactions);

    this.transactions$.pipe(
      distinctUntilChanged(),
      filter(Boolean),
      tap((transactions: OrganizationTransactionsStateModel) => {
        if (transactions.list) {
          const transactionsData = transactions.list.filter(t => ['invoice', 'credit'].indexOf(t.type) > -1);
          // console.log('Transactions:', transactions.list, transactionsData);
          this.dataSource = new MatTableDataSource(transactionsData);

          // Get transaction detail

          if (this.isGetTransaction) {
            this.isGetTransaction = false;
            this.getTransaction();
          }
        }
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();

    // Transaction detail URL

    this.sanitizedInvoiceUrl$ = this.transactions$.pipe(
      map(transactions => transactions.currentInvoiceUrl),
      distinctUntilChanged(),
      filter(Boolean),
      map((url: string) => this.sanitizer.bypassSecurityTrustResourceUrl(url + '&embedded=true'))
    );
  }

  navigateTransaction(transactionId: string, transactionType: string) {
    // console.log('Route parent:', this.route.parent.parent);
    this.router.navigate(['billing-invoices', transactionId.toString(), transactionType.toString()], {relativeTo: this.route.parent.parent});
  }

  getTransaction() {
    // console.log('Get transaction:', this.transactionId, this.transactionType);
    this.isDetail = true;
    // this.store.dispatch(new GetOrganizationInvoice(this.transactionId));
    this.store.dispatch(new GetCustomerTransaction(this.transactionId, this.transactionType));
  }
}
