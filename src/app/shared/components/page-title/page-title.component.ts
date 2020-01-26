import {AfterViewInit, Component, ElementRef, HostBinding, Input, OnDestroy, OnInit} from '@angular/core';
import {Title} from '@angular/platform-browser';

@Component({
  selector: 'app-page-title',
  templateUrl: './page-title.component.html',
  styleUrls: ['./page-title.component.scss']
})
export class PageTitleComponent implements AfterViewInit, OnDestroy {
  @HostBinding('style.background-color')
  @Input() color: string = null;

  private siteTitle = 'Power My Analytics';

  constructor(private titleService: Title, private elRef: ElementRef) {
  }

  ngAfterViewInit() {
    const content = this.elRef.nativeElement.innerText.trim();
    if(content.length > 0) {
      this.titleService.setTitle(this.siteTitle + ' - ' + content);
    }
  }

  ngOnDestroy() {
    this.titleService.setTitle(this.siteTitle)
  }
}
