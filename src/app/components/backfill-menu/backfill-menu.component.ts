import {Component, HostListener, OnInit} from '@angular/core';

@Component({
  selector: 'app-backfill-menu',
  templateUrl: './backfill-menu.component.html',
  styleUrls: ['./backfill-menu.component.scss']
})
export class BackfillMenuComponent implements OnInit {

  constructor() { }

  ngOnInit() {
  }

  preventClose(e: Event) {
    e.preventDefault();
    e.stopPropagation();
  }

}
