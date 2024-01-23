import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {FormsModule, ReactiveFormsModule} from '@angular/forms';
import {TranslocoModule} from '@ngneat/transloco';
import {NgxsModule} from '@ngxs/store';
import {SharedModule} from '@shared/shared.module';
import {TemplatesState} from '../../core/store/templates/templates.state';
import {ConnectorsState} from '@store/connectors/connectors.state';
import {TemplatesRoutingModule} from './templates-routing.module';
import {TemplatesComponent} from './templates.component';
import {TemplateCardComponent} from './components/template-card/template-card.component';
import {TemplateDialogComponent} from './components/template-dialog/template-dialog.component';
import {MatButtonModule} from '@angular/material/button';
import {MatDialogModule} from '@angular/material/dialog';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatInputModule} from '@angular/material/input';
import {MatProgressBarModule} from '@angular/material/progress-bar';
import {MatSelectModule} from '@angular/material/select';
import {MatTooltipModule} from '@angular/material/tooltip';
import {MatMenuModule} from '@angular/material/menu';
import {MatCardModule} from '@angular/material/card';
import {MatProgressSpinnerModule} from '@angular/material/progress-spinner';
import {MatCheckboxModule} from '@angular/material/checkbox';
import {TemplateAddDialogComponent} from './components/template-add-dialog/template-add-dialog.component';
import {MatToolbarModule} from '@angular/material/toolbar';
import {DragDropModule} from '@angular/cdk/drag-drop';
import {MatBadgeModule} from '@angular/material/badge';

@NgModule({
  declarations: [TemplatesComponent, TemplateCardComponent, TemplateDialogComponent, TemplateAddDialogComponent],
  imports: [
    CommonModule,
    TemplatesRoutingModule,
    NgxsModule.forFeature([TemplatesState, ConnectorsState]),
    SharedModule,
    TranslocoModule,
    ReactiveFormsModule,
    FormsModule,
    MatButtonModule,
    MatProgressBarModule,
    MatTooltipModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDialogModule,
    MatMenuModule,
    MatCardModule,
    MatProgressSpinnerModule,
    MatCheckboxModule,
    MatProgressBarModule,
    MatToolbarModule,
    MatBadgeModule,
    DragDropModule,
  ],
})
export class TemplatesModule {}
