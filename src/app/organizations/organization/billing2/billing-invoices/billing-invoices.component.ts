import {Component, OnInit} from '@angular/core';
import {Select, Store} from '@ngxs/store';
import {Observable} from 'rxjs';
import {distinctUntilChanged, filter, map, tap, takeUntil} from 'rxjs/operators';
import {BaseComponent} from '@shared/components/base/base.component';
import {GetOrganizationInvoice, ListOrganizationInvoices} from '@store/organizations/organizations.actions';
import {OrganizationsInvoicesStateModel} from '@store/organizations/organizations.state';
import {ZohoInvoice} from '@sharedRoot/interfaces/zoho-subscriptions.interface';
import {MatTableDataSource} from '@angular/material/table';
import {DomSanitizer, SafeUrl} from '@angular/platform-browser';
import {ActivatedRoute, Router} from '@angular/router';

@Component({
  selector: 'app-billing-invoices',
  templateUrl: './billing-invoices.component.html',
  styleUrls: ['./billing-invoices.component.scss']
})
export class BillingInvoicesComponent extends BaseComponent implements OnInit {
  @Select(state => state.organizations.invoices) invoices$: Observable<OrganizationsInvoicesStateModel>;

  dataSource: MatTableDataSource<ZohoInvoice>;
  displayedColumns: string[] = ['invoice_date', 'number', 'status', 'total', 'actions'];

  invoiceId: string = '0';
  sanitizedInvoiceUrl$: Observable<SafeUrl>;
  isGetInvoice = false;
  isInvoiceDetail = false;

  constructor(private store: Store,  
              private router: Router,
              private route: ActivatedRoute,
              private sanitizer: DomSanitizer) {
    super();
  }

  ngOnInit() {
    // Allow direct link to invoice

    this.route.params.subscribe(params => {
      const invoiceIdNew = params['id'];
      console.log('Invoice ID:', invoiceIdNew);

      if (invoiceIdNew === '0') {
        // No request for specific invoice

        this.isGetInvoice = false;
        this.isInvoiceDetail = false;
      } else if (invoiceIdNew != this.invoiceId) {
        // Get the invoice immediately when the invoices list is already loaded, or get the invoice after invoices list loads

        this.invoiceId = invoiceIdNew;
        
        if (this.dataSource) {
          this.getInvoice(this.invoiceId);
          this.isGetInvoice = false;
        } else {
          this.isGetInvoice = true;
        }
      }
    });

    // Invoices list

    this.store.dispatch(ListOrganizationInvoices);

    this.invoices$.pipe(
      distinctUntilChanged(),
      filter(Boolean),
      tap((organizationInvoices: OrganizationsInvoicesStateModel) => {
        if (organizationInvoices.list) {
          console.log('Invoices:', organizationInvoices);
          this.dataSource = new MatTableDataSource(organizationInvoices.list);

          if (this.isGetInvoice) {
            this.isGetInvoice = false;
            this.getInvoice(this.invoiceId);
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
  }

  navigateInvoice(invoiceId: string) {
    //const url = this.router.url.split('/').slice(0, -1).join('/') + '/' + invoiceId.toString();
    //this.router.navigate([url]);

    console.log('Route parent:', this.route.parent.parent);
    this.router.navigate(['billing-invoices', invoiceId.toString()], {relativeTo: this.route.parent.parent});
  }

  getInvoice(invoiceId: string) {
    console.log('Get invoice:', invoiceId);
    this.isInvoiceDetail = true;
    this.store.dispatch(new GetOrganizationInvoice(invoiceId));
  }
}
