import { Component, Input, OnInit } from '@angular/core';
import { PublicUserData } from '../../../../../shared/types/user';

@Component({
  selector: 'app-table-user-cell',
  templateUrl: './table-user-cell.component.html',
  styleUrls: ['./table-user-cell.component.scss']
})
export class TableUserCellComponent implements OnInit {

  @Input() userData: PublicUserData;

  constructor() {
    //
  }

  ngOnInit() {
  }

}
