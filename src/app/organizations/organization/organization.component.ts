import { Component, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute } from '@angular/router';
import { Select, Store } from '@ngxs/store';
import { BaseComponent } from '@shared/components/base/base.component';
import { Organizations } from '@store/organizations/organizations.actions';
import { OrganizationsState } from '@store/organizations/organizations.state';
import { Observable } from 'rxjs';
import { first, takeUntil, tap } from 'rxjs/operators';
import { OrganizationModel } from '../../../../shared/models/organization.model';
import { OrganizationNameDialogComponent } from './components/organization-name-dialog/organization-name-dialog.component';

@Component({
  selector: 'app-organization',
  templateUrl: './organization.component.html',
  styleUrls: ['./organization.component.scss']
})
export class OrganizationComponent extends BaseComponent implements OnInit {

  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;

  constructor(private store: Store, private route: ActivatedRoute, private dialog: MatDialog) {
    super();
  }

  ngOnInit() {
    this.setOrganizationByParams();
    this.checkOrganizationName();
  }

  checkOrganizationName() {
    return this.organization$.pipe(
      first(organization => Boolean(organization)),
      tap(organization => !organization.name ? this.openOrganizationNameDialog() : null),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
    // return true;
  }

  /**
   * Set organization by a given parameter
   */
  private setOrganizationByParams() {
    this.store.dispatch(
      new Organizations.Select(this.route.snapshot.paramMap.get('id'))
    )
  }

  private openOrganizationNameDialog() {
    console.log('openOrganizationNameDialog');
    this.dialog.open(OrganizationNameDialogComponent, {
      disableClose: true
    })
  }

}
