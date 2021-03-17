import {Component, OnInit} from '@angular/core';
import {ActivatedRoute, Router} from '@angular/router';
import {Select} from '@ngxs/store';
import {Observable} from 'rxjs';
import {distinctUntilChanged, filter, takeUntil, tap} from 'rxjs/operators';
import {BaseComponent} from '@shared/components/base/base.component';
import {SheetsStateModel} from '@store/sheets/sheets.state';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {OrganizationModel} from '@pma/shared/types/organization';

@Component({
  selector: 'app-google-sheets',
  templateUrl: './google-sheets.component.html',
  styleUrls: ['./google-sheets.component.scss']
})
export class GoogleSheetsComponent extends BaseComponent implements OnInit {

  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.sheets) sheetsData$: Observable<SheetsStateModel>;

  connectionsCount = 0;
  linkAddonMarketplace = 'https://workspace.google.com/marketplace/app/data_connnector/606653648723';

  constructor(private router: Router,
              private route: ActivatedRoute) {
    super();
  }

  ngOnInit() {
    // Check for connections for organization user

    this.organization$.pipe(
      filter(Boolean),
      distinctUntilChanged(),
      tap((organization: OrganizationModel) => {
        // console.log('Organization connections:', organization.connections);
        this.connectionsCount = organization.connections.size;
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }
}
