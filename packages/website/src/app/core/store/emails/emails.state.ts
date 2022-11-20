import {Injectable} from '@angular/core';
import {EmailsAdminService} from '@core/services/emails/emails.service';
import {Action, State, StateContext} from '@ngxs/store';
import {DisplayError} from '@store/app/app.actions';
import {HttpErrorsService} from '@core/services/http-errors/http-errors.service';
import {DeleteEmailTemplate, StreamEmailTemplates, TestEmailTemplate, UpdateEmailTemplate} from './emails.actions';
import {tap} from 'rxjs/operators';

export interface EmailTemplate {
  template: string; // Mailchimp template name
  subject: string;
  titleText: string;
  subtitleHtml: string;
  footerHtml: string;
  buttonText: string;
  buttonUrl: string;
  isHubNotification: boolean;
  hubNotification: string;
  tokens: string; // CSV of replacable tokens
}

export interface EmailTemplates {
  [group: string]: {
    [id: string]: {
      [lang: string]: EmailTemplate;
    };
  };
}

export interface EmailsStateModel {
  templates: EmailTemplates;
}

const initialState: EmailsStateModel = {
  templates: null,
};

@Injectable()
@State<EmailsStateModel>({
  name: 'emails',
  defaults: initialState,
})
export class EmailsState {
  constructor(private service: EmailsAdminService, private httpErrorsService: HttpErrorsService) {}

  ngxsOnInit({dispatch}: StateContext<EmailsStateModel>): void {
    dispatch(StreamEmailTemplates);
  }

  @Action(StreamEmailTemplates)
  stream({patchState}: StateContext<EmailsStateModel>) {
    return this.service.streamEmailTemplates().pipe(
      tap((templates: EmailTemplates) => {
        // console.log('EmailTemplates stream update:', templates);
        patchState({templates});
      })
    );
  }

  @Action(UpdateEmailTemplate)
  async updateEmailTemplate(
    {dispatch}: StateContext<EmailsStateModel>,
    {group, name, lang, template}: UpdateEmailTemplate
  ) {
    try {
      await this.service.updateEmailTemplate(group, name, lang, template);
    } catch (e) {
      dispatch(new DisplayError(this.httpErrorsService.translateError(e)));
    }
  }

  @Action(DeleteEmailTemplate)
  async deleteEmailTemplate({dispatch}: StateContext<EmailsStateModel>, {group, name, lang}: DeleteEmailTemplate) {
    try {
      await this.service.deleteEmailTemplate(group, name, lang);
    } catch (e) {
      dispatch(new DisplayError(this.httpErrorsService.translateError(e)));
    }
  }

  @Action(TestEmailTemplate)
  async testEmailTemplate(
    {dispatch}: StateContext<EmailsStateModel>,
    {group, name, lang, email, isEndToEnd}: TestEmailTemplate
  ) {
    try {
      await this.service.testEmailTemplate(group, name, lang, email, isEndToEnd);
    } catch (e) {
      dispatch(new DisplayError(this.httpErrorsService.translateError(e)));
    }
  }
}
