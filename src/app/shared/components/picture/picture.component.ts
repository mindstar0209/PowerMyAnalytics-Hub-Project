import {Component, ElementRef, Input, OnInit, ViewChild} from '@angular/core';

@Component({
  selector: 'app-picture',
  templateUrl: './picture.component.html',
  styleUrls: ['./picture.component.scss']
})
export class PictureComponent implements OnInit {
  @ViewChild('picture') pictureEl: ElementRef;

  @Input() srcset: string;
  @Input() encapsulate: string = 'width';
  @Input() formats: string[] = ['png', 'webp'];
  @Input() external = false;
  @Input() alt = 'picture';

  constructor() {
  }

  ngOnInit() {
  }

  presentImage() {
    this.pictureEl.nativeElement.classList.remove('loading');
  }
}
