import { Component, OnInit } from '@angular/core';
import {Select} from '@ngxs/store';
import {Observable} from 'rxjs';
import {ConnectorsStateModel} from '@store/connectors/connectors.state';
import {LogsStateModel} from '@store/logs/logs.state';
import {MatDialogRef} from '@angular/material/dialog';

@Component({
  selector: 'app-logs-dialog',
  templateUrl: './logs-dialog.component.html',
  styleUrls: ['./logs-dialog.component.scss']
})
export class LogsDialogComponent implements OnInit {
  @Select(state => state.logs) logs$: Observable<LogsStateModel>;

  constructor(private dialogRef: MatDialogRef<LogsDialogComponent>) { }

  ngOnInit() {
  }

  close() {
    return this.dialogRef.close();
  }
}
