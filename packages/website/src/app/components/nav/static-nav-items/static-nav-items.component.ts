import {Component, OnInit} from '@angular/core';
import {IconName} from '@fortawesome/free-brands-svg-icons';

interface NavMenu {
  title?: string;
  icon?: IconName;
  href?: string;
  link?: string;
  children?: NavMenu[];
}

@Component({
  selector: 'app-static-nav-items',
  templateUrl: './static-nav-items.component.html',
  styleUrls: ['./static-nav-items.component.scss']
})
export class StaticNavItemsComponent implements OnInit {

  menu: NavMenu[] = [
    /*
    {
      title: 'products',
      children: [
        {title: 'dataStudio', href: '/products/data-studio'},
        // {title: 'googleAnalytics', href: '/products/google-analytics'}
      ],
    },
    {
      title: 'home',
      link: '/'
    },
    {
      title: 'plans',
      link: '/plans'
    },
    {
      title: 'resources',
      link: '/resources'
    },
    */
    {
      //title: 'support',
      icon: 'question-circle' as IconName,
      href: 'https://support.powermyanalytics.com/portal/kb'
    }
  ];

  constructor() {
  }

  ngOnInit() {
  }

}
