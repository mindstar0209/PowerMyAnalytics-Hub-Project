import {Component, OnInit} from '@angular/core';
import {Router} from '@angular/router';
import {Store} from '@ngxs/store';
import {BaseComponent} from '@shared/components/base/base.component';
import {OrganizationsStateModel} from '@store/organizations/organizations.state';
import {first, takeUntil, tap} from 'rxjs/operators';
import {getFirstKey} from '../../../shared/utils';

@Component({
  selector: 'app-organizations',
  templateUrl: './organizations.component.html',
  styleUrls: ['./organizations.component.scss']
})
export class OrganizationsComponent extends BaseComponent implements OnInit {

  constructor(private store: Store, private router: Router) {
    super();
  }

  ngOnInit() {
    this.navigateToOrganization();
  }

  private navigateToOrganization() {
    this.store.select<OrganizationsStateModel>(state => state.organizations).pipe(
      first(state => state.isInitialized),
      tap(state => this.router.navigate([`organizations/${getFirstKey(state.entities)}`], {
        queryParamsHandling: 'merge'
      })),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }

}
