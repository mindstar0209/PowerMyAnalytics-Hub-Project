import {ChangeDetectionStrategy, Component, EventEmitter, Input, OnInit, Output} from '@angular/core';

@Component({
  selector: 'app-nav',
  templateUrl: './nav.component.html',
  styleUrls: ['./nav.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavComponent implements OnInit {
  @Input() isSidenavOpen: boolean;
  @Output() toggleSidenav = new EventEmitter<void>();
  
  constructor() {
  }

  ngOnInit() {
  }
}
