import {Component, OnInit} from '@angular/core';
import {FormControl, FormGroup, Validators} from '@angular/forms';
import {MatDialogRef} from '@angular/material/dialog';
import {Select, Store} from '@ngxs/store';
import {BaseComponent} from '@shared/components/base/base.component';
import {SetOrganizationName} from '@store/organizations/organizations.actions';
import {takeUntil, tap} from 'rxjs/operators';
import {Observable} from 'rxjs';
import {UserModel} from '@pma/shared/types/user';

@Component({
  selector: 'app-organization-name-dialog',
  templateUrl: './organization-name-dialog.component.html',
  styleUrls: ['./organization-name-dialog.component.scss'],
})
export class OrganizationNameDialogComponent extends BaseComponent implements OnInit {
  @Select(state => state.auth.user) user$: Observable<UserModel>;

  isLoading = false;

  form: FormGroup = new FormGroup({
    name: new FormControl(null, {
      validators: [
        Validators.required,
        Validators.minLength(3),
        Validators.maxLength(50),
        Validators.pattern(/^\S/),
        Validators.pattern(/\S$/),
      ],
    }),
  });

  constructor(private store: Store, private dialogRef: MatDialogRef<OrganizationNameDialogComponent>) {
    super();
  }

  ngOnInit() {
    this.user$
      .pipe(
        tap(user => {
          this.form.patchValue({name: `${user.displayName}'s Hub`});
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();
  }

  submit() {
    const name = this.form.get('name').value;
    this.isLoading = true;
    this.store
      .dispatch(new SetOrganizationName(name))
      .pipe(takeUntil(this.ngUnsubscribe))
      .subscribe({
        error: (err: any) => (this.isLoading = false),
        complete: () => this.dialogRef.close(),
      });
  }
}
