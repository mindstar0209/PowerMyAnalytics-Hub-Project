import {Component, HostBinding, Input, OnInit} from '@angular/core';

@Component({
  selector: 'app-page-title',
  templateUrl: './page-title.component.html',
  styleUrls: ['./page-title.component.scss']
})
export class PageTitleComponent implements OnInit {
  @HostBinding('style.background-color')
  @Input() color: string = null;

  constructor() {
  }

  ngOnInit() {
  }

}
