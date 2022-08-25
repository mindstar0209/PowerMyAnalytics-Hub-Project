import {Injectable} from '@angular/core';
import {TemplatesService} from '@core/services/templates/templates.service';
import {Action, State, StateContext} from '@ngxs/store';
import {HttpErrorsService} from '@core/services/http-errors/http-errors.service';
import {StreamTemplates} from './templates.actions';
import {catchError, tap} from 'rxjs/operators';
import {TemplateModel} from '../../../../../../shared/types/template';
import {DisplayError} from '../app/app.actions';

export interface TemplatesStateModel {
  isInitialized: boolean;
  templates: TemplateModel[];
}

const initialState: TemplatesStateModel = {
  isInitialized: false,
  templates: null,
};

@Injectable()
@State<TemplatesStateModel>({
  name: 'templates',
  defaults: initialState
})
export class TemplatesState {

  constructor(private service: TemplatesService, private httpErrorsService: HttpErrorsService) {
  }

  ngxsOnInit({dispatch}: StateContext<TemplatesStateModel>): void {
    dispatch(StreamTemplates);
  }

  @Action(StreamTemplates)
  stream({patchState, dispatch}: StateContext<TemplatesStateModel>) {
    return this.service.templates$.pipe(
      tap((templates: TemplateModel[]) => {
        patchState({
          isInitialized: true,
          templates
        });
      }),
      catchError(e => dispatch(new DisplayError(e)))
    );
  }
}
