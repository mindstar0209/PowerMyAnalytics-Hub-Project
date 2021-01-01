import {Component, Inject, OnInit} from '@angular/core';
import {MAT_DIALOG_DATA, MatDialog, MatDialogRef} from '@angular/material/dialog';
import {BaseComponent} from '@shared/components/base/base.component';

export interface TransactionDialogData {
  urlSanitized: string;
}

@Component({
  selector: 'app-transaction-dialog',
  templateUrl: './transaction-dialog.component.html',
  styleUrls: ['./transaction-dialog.component.scss']
})
export class TransactionDialogComponent extends BaseComponent implements OnInit {

  constructor(@Inject(MAT_DIALOG_DATA) public data: TransactionDialogData,
              private dialogRef: MatDialogRef<TransactionDialogComponent>) {
    super();
  }

  ngOnInit() {
  }

  close() {
    return this.dialogRef.close();
  }
}
