import {Component, Inject} from '@angular/core';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';

interface PromptDialogData {
  title: string;
  content: string;
}

@Component({
  selector: 'app-prompt-dialog',
  templateUrl: './prompt-dialog.component.html',
  styleUrls: ['./prompt-dialog.component.scss']
})
export class PromptDialogComponent {

  title: string;
  content: string;
  url: string;

  constructor(private dialogRef: MatDialogRef<PromptDialogComponent>,
              @Inject(MAT_DIALOG_DATA) private data: PromptDialogData) {
    this.title = data.title;
    this.content = data.content;

    // Extract support link from content
    const indexStart = this.content.indexOf('https://');
    if (indexStart > -1) {
      this.url = this.content.substring(indexStart);
      this.content = this.content.replace(this.url, '').replace(' | ', '');
    }
  }

  close() {
    this.dialogRef.close();
  }

}
