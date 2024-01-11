import {Injectable} from '@angular/core';
import {TemplatesService} from '@core/services/templates/templates.service';
import {Action, State, StateContext} from '@ngxs/store';
import {HttpErrorsService} from '@core/services/http-errors/http-errors.service';
import {AddTemplate, RemoveTemplate, StreamTemplates, UpdateTemplate} from './templates.actions';
import {catchError, tap} from 'rxjs/operators';
import {TemplateModel} from '../../../../../../shared/types/template';
import {DisplayError} from '../app/app.actions';
import {of} from 'rxjs';

export interface TemplatesStateModel {
  isInitialized: boolean;
  templates: TemplateModel[];
  currentTemplateId: string;
}

const initialState: TemplatesStateModel = {
  isInitialized: false,
  templates: null,
  currentTemplateId: '',
};

@Injectable()
@State<TemplatesStateModel>({
  name: 'templates',
  defaults: initialState,
})
export class TemplatesState {
  constructor(private service: TemplatesService, private httpErrorsService: HttpErrorsService) {}

  ngxsOnInit({dispatch}: StateContext<TemplatesStateModel>): void {
    dispatch(StreamTemplates);
  }

  @Action(StreamTemplates)
  stream({patchState, dispatch}: StateContext<TemplatesStateModel>) {
    return this.service.templates$.pipe(
      tap((templates: TemplateModel[]) => {
        patchState({
          isInitialized: true,
          templates,
        });
      }),
      catchError(e => dispatch(new DisplayError(e)))
    );
  }

  @Action(AddTemplate)
  async addTemplate({dispatch, patchState}: StateContext<TemplatesStateModel>, {template}: AddTemplate) {
    let templateCreated;

    try {
      templateCreated = await this.service.createTemplateDefinition(template);
      patchState({
        currentTemplateId: templateCreated.id,
      });
    } catch (e) {
      dispatch(new DisplayError(e));
    }

    return of(templateCreated);
  }

  @Action(UpdateTemplate)
  async UpdateTemplate({dispatch}: StateContext<TemplatesStateModel>, {id, template}: UpdateTemplate) {
    let templateUpdated;
    try {
      templateUpdated = await this.service.updateTemplateDefinition(id, template);
    } catch (e) {
      dispatch(new DisplayError(e));
    }

    return of(templateUpdated);
  }

  @Action(RemoveTemplate)
  async removeTemplate({dispatch}: StateContext<TemplatesStateModel>, {id}: RemoveTemplate) {
    try {
      return await this.service.removeTemplateDefinition(id);
    } catch (e) {
      dispatch(new DisplayError(e));
    }
  }
}
