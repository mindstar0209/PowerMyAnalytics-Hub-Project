import {Component, OnInit} from '@angular/core';
import {Observable} from 'rxjs';
import {filter, tap} from 'rxjs/operators';
import {Select, Store} from '@ngxs/store';
import {SetAccountAction, SetOrganizationAction} from '../../store/report/report.actions';
import {TemplateStateModel} from '../../store/template/template.state';
import {SetTemplateApiDataAccountAction, SetTemplateSkipConnector} from '../../store/template/template.actions';
import {PMAService} from '../../services/pma.service.interface';
import {TrackingService} from '../../services/tracking.service';

@Component({
  selector: 'app-account',
  templateUrl: './account.component.html',
  styleUrls: ['./account.component.scss'],
})
export class AccountComponent implements OnInit {
  @Select(state => state.data.organizations) organizations$: Observable<any[]>;
  @Select(state => state.data.accounts) accounts$: Observable<any[]>;
  @Select(state => state.report.organizationId) organizationId$: Observable<string>;
  @Select(state => state.report.accountId) accountId$: Observable<string>;
  @Select(state => state.report.connector) connector$: Observable<string>;
  @Select(state => state.template) template$: Observable<any>;

  provider: string;
  organizationId: string;
  accountId: string;
  accountsSorted: any[] = [];
  template: TemplateStateModel;
  isSkipOrganizationSelect = false;

  constructor(private store: Store, private pmaService: PMAService, private trackingService: TrackingService) {
    // Skip organization selector when the platform is 'hub'
    if (pmaService.platform === 'hub' && pmaService.organizationId) {
      this.isSkipOrganizationSelect = true;
    }

    // Observables

    this.organizationId$.subscribe(organizationId => (this.organizationId = organizationId));
    this.accountId$.subscribe(accountId => (this.accountId = accountId));

    // Sort accounts

    this.accounts$.subscribe((accountsRaw: any[] | null) => {
      // Sort on a mutable copy of the state object
      // NOTE: The accounts observable may an object instead of an array when there is an error

      if (accountsRaw !== null && Array.isArray(accountsRaw)) {
        this.accountsSorted = accountsRaw
          .slice()
          .sort((a, b) => (a.displayName < b.displayName ? -1 : a.displayName > b.displayName ? 1 : 0));
      }

      if (this.template && this.template.templateReportIndex > -1) {
        this.store.dispatch(new SetTemplateApiDataAccountAction(this.accountsSorted));
        // console.log('Template set apiData accounts:', this.template.templateReportIndex);
      }
    });

    this.template$.subscribe(template => {
      this.template = template;
    });
  }

  ngOnInit() {
    this.connector$
      .pipe(
        filter(Boolean),
        tap((connector: string) => (this.provider = connector.split('_')[0]))
      )
      .subscribe();
  }

  setOrganization(organizationId: string) {
    this.store.dispatch(new SetOrganizationAction(organizationId));
    this.trackingStart(organizationId);
  }

  async trackingStart(organizationId: string) {
    const trackers = await this.pmaService.getGaTrackers(organizationId);
    this.trackingService.setTrackers(organizationId, trackers);
    this.trackingService.log('organization', this.provider);
  }

  setAccount(accountId: string) {
    if (!accountId) {
      // Skip connector in template
      this.store.dispatch(new SetTemplateSkipConnector());
    }

    this.store.dispatch(new SetAccountAction(accountId));
  }

  accountLabel(account) {
    let label = account.displayName;
    if (account.email) {
      label += ` (${account.email})`;
    }

    return label;
  }

  connectorImage(logoName: string) {
    return `https://hub.powermyanalytics.com/assets/images/providers/${logoName}.svg`;
  }
}
