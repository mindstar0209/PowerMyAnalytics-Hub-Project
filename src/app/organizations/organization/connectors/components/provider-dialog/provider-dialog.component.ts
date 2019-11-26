import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA } from '@angular/material/dialog';
import { ProviderType } from '../../../../../../../shared/interfaces/provider.interface';

interface DialogData {
  type: ProviderType;
}

@Component({
  selector: 'app-provider-dialog',
  templateUrl: './provider-dialog.component.html',
  styleUrls: ['./provider-dialog.component.scss']
})
export class ProviderDialogComponent implements OnInit {

  constructor(@Inject(MAT_DIALOG_DATA) {type}: DialogData) { }

  ngOnInit() {
  }

}
