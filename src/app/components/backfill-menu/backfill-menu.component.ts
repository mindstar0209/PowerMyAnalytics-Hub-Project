import {Component, HostListener, OnInit} from '@angular/core';
import {yearTime} from '../../../../shared/utils/date/date';

@Component({
  selector: 'app-backfill-menu',
  templateUrl: './backfill-menu.component.html',
  styleUrls: ['./backfill-menu.component.scss']
})
export class BackfillMenuComponent  {
  minDate: Date = new Date(Date.now() - yearTime * 2);
  maxDate: Date = new Date();

  preventClose(e: Event) {
    e.preventDefault();
    e.stopPropagation();
  }
}
