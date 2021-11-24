import {Component, Input, OnInit} from '@angular/core';

// import {Report} from '../../services/report.types';

@Component({
  selector: 'app-preview',
  templateUrl: './preview.component.html',
  styleUrls: ['./preview.component.scss']
})
export class PreviewComponent implements OnInit {

  @Input() report: any;
  @Input() platform: string;

  constructor() {
  }

  ngOnInit(): void {
  }
}
