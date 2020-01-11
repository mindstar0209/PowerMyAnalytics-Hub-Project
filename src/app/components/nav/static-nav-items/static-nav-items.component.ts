import {Component, OnInit} from '@angular/core';

interface NavMenu {
  title: string;
  href?: string;
  children?: NavMenu[];
}

@Component({
  selector: 'app-static-nav-items',
  templateUrl: './static-nav-items.component.html',
  styleUrls: ['./static-nav-items.component.scss']
})
export class StaticNavItemsComponent implements OnInit {

  menu: NavMenu[] = [
    // {
    //   title: 'products',
    //   children: [
    //     {title: 'product_1', href: '#'},
    //     {title: 'product_2', href: '#'}
    //   ],
    // },
    {
      title: 'pricing',
      href: '#',
    },
    {
      title: 'contact',
      href: '#',
    },
    {
      title: 'support',
      href: 'https://support.powermyanalytics.com/portal/kb',
    }
  ];

  constructor() {
  }

  ngOnInit() {
  }

}
