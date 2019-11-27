import {Component, Input, OnInit} from '@angular/core';

@Component({
  selector: 'app-picture',
  templateUrl: './picture.component.html',
  styleUrls: ['./picture.component.scss']
})
export class PictureComponent implements OnInit {

  @Input() srcset: string; // TODO default image if null
  @Input() sources: string[] = ['webp', 'png'];
  @Input() alt = 'picture';

  constructor() {
  }

  ngOnInit() {
  }

  presentImage(event) {
    event.path[1].classList.remove('loading');
  }

  getFormat(source?: string) {
    return source ? `.${source}` : Array.isArray(this.sources) ? this.sources[this.sources.length - 1] : '';
  }

}
