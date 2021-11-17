import { Component, OnInit, Input } from '@angular/core';
//import {Report} from '../../services/report.types';

@Component({
  selector: 'preview',
  templateUrl: './preview.component.html',
  styleUrls: ['./preview.component.scss']
})
export class PreviewComponent implements OnInit {

  @Input() report: any;
  @Input() platform: string;
  
  constructor() { }

  ngOnInit(): void {
  }
}
