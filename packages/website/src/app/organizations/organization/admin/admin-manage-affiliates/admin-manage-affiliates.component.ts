import {Component} from '@angular/core';
import {BaseComponent} from '@shared/components/base/base.component';
import {AffiliateService} from '@core/services/affiliates/affiliate.service';
import {MatSnackBar} from '@angular/material/snack-bar';
import {Observable} from 'rxjs';
import {Select, Store} from '@ngxs/store';
import {StopProcessing} from '@store/app/app.actions';
import {AffiliateDialogComponent} from '../affiliate-dialog/affiliate-dialog.component';
import {takeUntil} from 'rxjs/operators';
import {MatDialog} from '@angular/material/dialog';
import {Router} from '@angular/router';

export interface SscidResponse extends Response {
  sscid: string;
}

export interface AffiliateTransactionType {
  Lead: 'lead';
  Sale: 'sale';
}

export interface AffiliateTransaction {
  subscriptionId: string;
  sscid: string;
  amount?: number;
  transtype?: string;
  affiliateId: string;
}

@Component({
  selector: 'app-admin-manage-affiliates',
  templateUrl: './admin-manage-affiliates.component.html',
  styleUrls: ['./admin-manage-affiliates.component.scss'],
})
export class AdminManageAffiliatesComponent extends BaseComponent {
  @Select(state => state.app.isProcessing) isProcessing$: Observable<boolean>;

  isProcessing = false;
  sscid: any = '';

  constructor(
    private affiliateService: AffiliateService,
    private snackBar: MatSnackBar,
    private store: Store,
    private router: Router,
    private dialog: MatDialog
  ) {
    super();
  }

  openDialog() {
    this.store.dispatch(new StopProcessing());

    const dialogRef = this.dialog.open(AffiliateDialogComponent, {
      data: {},
      panelClass: ['affiliate-dialog', 'main-dialog'],
      autoFocus: false,
    });

    dialogRef.afterClosed().pipe(takeUntil(this.ngUnsubscribe)).subscribe();
  }
}
