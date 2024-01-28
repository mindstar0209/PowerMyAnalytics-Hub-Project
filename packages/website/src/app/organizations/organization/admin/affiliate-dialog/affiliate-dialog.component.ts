import {Component, OnInit} from '@angular/core';
import {BaseComponent} from '@shared/components/base/base.component';
import {AffiliateService} from '@core/services/affiliates/affiliate.service';
import {MatSnackBar} from '@angular/material/snack-bar';
import {Observable} from 'rxjs';
import {Select, Store} from '@ngxs/store';
import {StartProcessing, StopProcessing} from '@store/app/app.actions';
import {FormControl, FormGroup, Validators} from '@angular/forms';
import {AffiliateTransaction} from '../admin-manage-affiliates/admin-manage-affiliates.component';
import {ConfirmDialogComponent} from '@shared/components/confirm-dialog/confirm-dialog.component';
import {MatDialog} from '@angular/material/dialog';

export interface SscidResponse extends Response {
  sscid: string;
}

export interface AffiliateTransactionType {
  lead: 'lead';
  sale: 'sale';
}

@Component({
  selector: 'app-affiliate-dialog',
  templateUrl: './affiliate-dialog.component.html',
  styleUrls: ['./affiliate-dialog.component.scss'],
})
export class AffiliateDialogComponent extends BaseComponent implements OnInit {
  @Select(state => state.app.isProcessing) isProcessing$: Observable<boolean>;
  form: FormGroup = new FormGroup({});
  transactionTypes = ['lead', 'sale'];

  isProcessing = false;
  sscid: any = '';

  constructor(
    private affiliateService: AffiliateService,
    private snackBar: MatSnackBar,
    private store: Store,
    private dialog: MatDialog
  ) {
    super();
    this.form = new FormGroup({
      affiliate: new FormGroup({
        type: new FormControl('', Validators.required),
        affiliateId: new FormControl('', [Validators.required, Validators.pattern(/^\d+$/)]),
      }),
      subscription: new FormGroup({
        subscriptionId: new FormControl('', [Validators.required, Validators.pattern(/^\d+$/)]),
        amount: new FormControl('', [
          Validators.required,
          Validators.pattern(/^\d+(\.\d{1,2})?$/), // Validates for number with up to two decimal places
          Validators.min(0.0), // Validates for positive numbers
          Validators.max(3000), // Validates the max value
        ]),
      }),
      clickId: new FormGroup({
        sscid: new FormControl(''),
      }),
    });
  }

  ngOnInit() {
    this.isProcessing$.subscribe(isProcessing => (this.isProcessing = isProcessing));
    this.form.get('affiliate.type')?.valueChanges.subscribe(type => {
      const amountControl = this.form.get('subscription.amount');
      if (type === 'sale') {
        amountControl?.setValidators([
          Validators.required,
          Validators.pattern(/^\d+(\.\d{1,2})?$/),
          Validators.min(0.0),
          Validators.max(3000),
        ]);
      } else {
        // Set the amount to 0.00 and remove validators for 'lead' type
        amountControl?.setValue(0.0);
        amountControl?.setValidators(null);
      }
      amountControl?.updateValueAndValidity(); // Update the validity of the 'amount' control
    });
    this.form.get('affiliate.affiliateId')?.valueChanges.subscribe(() => {
      this.sscid = '';
      this.form.get('clickId.sscid')?.setValue('');
    });
  }

  async onSubmit() {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      data: {content: 'Confirm this transaction?'},
      maxWidth: '150vw',
    });
    dialogRef.afterClosed().subscribe(async confirmed => {
      if (confirmed) {
        this.store.dispatch(new StartProcessing());

        const params: AffiliateTransaction = {
          subscriptionId: this.form.get('subscription.subscriptionId')?.value,
          sscid: this.form.get('clickId.sscid')?.value,
          amount: this.form.get('subscription.amount')?.value,
          transtype: this.form.get('affiliate.type')?.value,
        };

        try {
          const response = await this.affiliateService.newTransaction(params);
          console.log(response);
          if (response.status === 200) {
            this.snackBar.open(`Successfully submitted`, 'Close', {
              duration: 3000,
            });
          }
        } catch (e) {
          console.error(e);
          this.snackBar.open('Failed to submit', 'Close', {
            duration: 3000,
          });
        } finally {
          this.store.dispatch(new StopProcessing());
          this.close();
        }
      } else {
        console.log('Transaction submission cancelled by the user.');
      }
    });
  }

  getSscid() {
    this.store.dispatch(new StartProcessing());
    // chris's affiliate ID '140936'
    try {
      this.affiliateService.getClickId(this.form.value.affiliate.affiliateId).then((response: SscidResponse) => {
        console.log(response.body, response.sscid, response);
        this.sscid = response.sscid ? response.sscid : 'Error - Check affiliate ID';
        console.log(this.sscid, this.form.get('clickId.sscid')?.value);
        this.form.get('clickId.sscid')?.setValue(this.sscid);
        this.store.dispatch(new StopProcessing());
      });
      this.snackBar.open(`Generating SSCID`, 'Close', {
        duration: 2000,
      });
    } catch (e) {
      console.error(e);
      this.store.dispatch(new StopProcessing());
    }
  }
  isButtonDisabled(): boolean {
    const sscid = this.form.get('clickId.sscid')?.value;
    return sscid === 'Error - Check affiliate ID' || sscid === '';
  }
  close() {
    this.dialog.closeAll();
  }
}
