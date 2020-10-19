import {Component, OnInit} from '@angular/core';
import {ActivatedRoute, Router} from '@angular/router';
import {Select, Store} from '@ngxs/store';
import {Observable} from 'rxjs';
import {distinctUntilChanged, filter, map, tap, takeUntil} from 'rxjs/operators';
import {BaseComponent} from '@shared/components/base/base.component';
import {SheetsStateModel} from '@store/sheets/sheets.state';
import {OrganizationsState} from '@core/store/organizations/organizations.state';
import {OrganizationModel} from 'shared/types/organization';

@Component({
  selector: 'app-excel',
  templateUrl: './excel.component.html',
  styleUrls: ['./excel.component.scss']
})
export class ExcelComponent extends BaseComponent implements OnInit {

  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.sheets) sheetsData$: Observable<SheetsStateModel>;

  connectionsCount = 0;

  constructor(private router: Router,
              private route: ActivatedRoute) {
    super();

    // Check for connections for organization user

    this.organization$.pipe(
      filter(Boolean),
      distinctUntilChanged(),
      tap((organization: OrganizationModel) => {
        this.connectionsCount = organization.connections.size;
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }

  ngOnInit() {
  }
}
