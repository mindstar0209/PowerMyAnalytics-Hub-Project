import {Component, Input} from '@angular/core';
import {dayTime, yearTime} from '../../../../shared/utils/date/date';
import {FormControl, FormGroup, Validators} from '@angular/forms';
import {Store} from '@ngxs/store';
import {BackfillGoogleAnalyticsImport} from '@store/google-analytics/google-analytics.actions';
import {takeUntil, tap} from 'rxjs/operators';
import {BaseComponent} from '@shared/components/base/base.component';
import {TranslocoService} from '@ngneat/transloco';
import {MatSnackBar} from '@angular/material/snack-bar';

@Component({
  selector: 'app-backfill-import',
  templateUrl: './backfill-import.component.html',
  styleUrls: ['./backfill-import.component.scss']
})
export class BackfillImportComponent extends BaseComponent {
  minDate: Date = new Date(Date.now() - yearTime * 2);
  maxDate: Date = new Date();

  form: FormGroup = new FormGroup({
    start: new FormControl(null, {validators: [Validators.required]}),
    end: new FormControl(new Date(), {validators: [Validators.required]})
  });

  @Input() importId: string;

  constructor(private store: Store,
              private transloco: TranslocoService,
              private snackBar: MatSnackBar) {
    super();
  }

  backfill(start: Date, end: Date) {
    const days = Math.floor((end.getTime() - start.getTime()) / (1000 * 3600 * 24));

    return this.store.dispatch(new BackfillGoogleAnalyticsImport(this.importId, days.toString())).pipe(
      tap(this.handleBackfillSuccess.bind(this)),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }

  private handleBackfillSuccess() {
    const translationPath = 'app.backfill-menu.alertSuccess';
    const message = this.transloco.translate(translationPath);

    this.snackBar.open(message, null, {duration: 5000});
  }

  backfillDays(days: number) {
    const start = new Date(Date.now() - dayTime * days);
    const end = new Date();

    return this.backfill(start, end);
  }

  backfillForm(e: Event) {
    // @ts-ignore
    e.propagate = true;

    const values = this.form.value;
    return this.backfill(values.start, values.end);
  }

  preventClose(e: Event) {
    if (!('propagate' in e)) {
      e.preventDefault();
      e.stopPropagation();
    }
  }
}
