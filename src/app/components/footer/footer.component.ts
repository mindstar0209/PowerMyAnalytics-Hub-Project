import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';

@Component({
  selector: 'app-footer',
  templateUrl: './footer.component.html',
  styleUrls: ['./footer.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FooterComponent implements OnInit {

  links: Array<{ text: string, href: string }> = [
    {text: 'about', href: '#' },
    {text: 'affiliates', href: '#' },
    {text: 'contact', href: '#' },
    {text: 'support', href: '#' },
    {text: 'privacy', href: '#' },
    {text: 'terms', href: '#' },
    {text: 'updates', href: '#' },
  ];

  socials: Array<{icon: string, href: string}> = [
    {icon: 'linkedin-in', href: 'https://www.linkedin.com/company/power-my-analytics/'},
    {icon: 'twitter', href: 'https://twitter.com/ShowMeROI'},
    {icon: 'facebook-f', href: 'https://www.facebook.com/PowerMyAnalytics/'},
  ];

  constructor() { }

  ngOnInit() {
  }

}
