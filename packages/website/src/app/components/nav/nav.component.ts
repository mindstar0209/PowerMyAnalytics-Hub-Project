import {ChangeDetectionStrategy, Component, EventEmitter, Input, OnInit, Output} from '@angular/core';

@Component({
  selector: 'app-nav',
  templateUrl: './nav.component.html',
  styleUrls: ['./nav.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavComponent implements OnInit {
  @Input() isSidenavOpen: boolean;
  @Input() isLoginRoute: boolean;
  @Input() isDarkMode: boolean;
  @Input() screenSize: string;
  @Output() toggleSidenav = new EventEmitter<void>();
  @Output() toggleTheme = new EventEmitter<void>();

  constructor() {
  }

  ngOnInit() {
  }
}
