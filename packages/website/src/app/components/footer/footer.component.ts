import {ChangeDetectionStrategy, Component, Input, OnInit} from '@angular/core';

@Component({
  selector: 'app-footer',
  templateUrl: './footer.component.html',
  styleUrls: ['./footer.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FooterComponent implements OnInit {
  @Input() isLoginRoute: boolean;

  links: Array<{ text: string, href: string }> = [
    {text: 'privacy', href: 'https://www.powermyanalytics.com/privacy/'},
    {text: 'terms', href: 'https://www.powermyanalytics.com/terms/'}
  ];

  constructor() {
  }

  ngOnInit() {
  }

}
