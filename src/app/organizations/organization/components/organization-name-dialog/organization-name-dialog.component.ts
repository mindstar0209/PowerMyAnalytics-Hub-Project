import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { MatDialogRef } from '@angular/material/dialog';
import { Store } from '@ngxs/store';
import { BaseComponent } from '@shared/components/base/base.component';
import { Organizations } from '@store/organizations/organizations.actions';
import { takeUntil } from 'rxjs/operators';

@Component({
  selector: 'app-organization-name-dialog',
  templateUrl: './organization-name-dialog.component.html',
  styleUrls: ['./organization-name-dialog.component.scss']
})
export class OrganizationNameDialogComponent extends BaseComponent {

  isLoading: boolean = false;

  form: FormGroup = new FormGroup({
    name: new FormControl(null, {
      validators: [Validators.required],
    })
  });

  constructor(private store: Store, private dialogRef: MatDialogRef<OrganizationNameDialogComponent>) {
    super();
  }

  submit() {
    const name = this.form.get('name').value;
    this.isLoading = true;
    this.store.dispatch(new Organizations.SetName(name)).pipe(takeUntil(this.ngUnsubscribe)).subscribe({
      error: (err: any) => this.isLoading = false,
      complete: () => this.dialogRef.close()
    });
  }

}
