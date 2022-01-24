import {Component, OnInit, Input} from '@angular/core';
import {ReportPreview} from '@pma/shared/types/reports';

@Component({
  selector: 'app-report-preview',
  templateUrl: './preview.component.html',
  styleUrls: ['./preview.component.scss']
})
export class ReportPreviewComponent implements OnInit {

  @Input() preview: ReportPreview;

  constructor() { }

  ngOnInit(): void {
  }

  getBooleanFriendly(value: boolean): string {
    if (value) {
      return 'True';
    } else {
      return 'False';
    }
  }
}
