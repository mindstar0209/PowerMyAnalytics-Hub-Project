import { Component, OnInit } from '@angular/core';
import {Select, Store} from '@ngxs/store';
import {GetOrganizationInvoice, ListOrganizationInvoices} from '@store/organizations/organizations.actions';
import {Observable} from 'rxjs';
import {ZohoInvoice} from '../../../../../../shared/interfaces/zoho-subscriptions.interface';
import {OrganizationsInvoicesStateModel} from '@store/organizations/organizations.state';
import {distinctUntilChanged, filter, map} from 'rxjs/operators';
import {DomSanitizer, SafeUrl} from '@angular/platform-browser';

@Component({
  selector: 'app-invoice-history',
  templateUrl: './invoice-history.component.html',
  styleUrls: ['./invoice-history.component.scss']
})
export class InvoiceHistoryComponent implements OnInit {
  @Select(state => state.organizations.invoices) invoices$: Observable<OrganizationsInvoicesStateModel>;
  sanitizedInvoiceUrl$: Observable<SafeUrl>;

  constructor(private store: Store, private sanitizer: DomSanitizer) { }

  ngOnInit() {
    this.store.dispatch(ListOrganizationInvoices);

    this.sanitizedInvoiceUrl$ = this.invoices$.pipe(
      map(invoices => invoices.currentInvoiceUrl),
      distinctUntilChanged(),
      filter(Boolean),
      map((url: string) => this.sanitizer.bypassSecurityTrustResourceUrl(url + "&embedded=true"))
    );
  }

  getInvoice(invoiceId: string) {
    this.store.dispatch(new GetOrganizationInvoice(invoiceId))
  }

}
