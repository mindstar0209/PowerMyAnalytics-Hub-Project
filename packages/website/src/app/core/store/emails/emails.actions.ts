export class StreamEmailTemplates {
  static readonly type = '[Emails] Stream Email Templates';
}

export class UpdateEmailTemplate {
  static readonly type = '[Emails] Update Email Template';

  constructor(public group: string, public name: string, public lang: string, public template: any) {}
}

export class DeleteEmailTemplate {
  static readonly type = '[Emails] Delete Email Template';

  constructor(public group: string, public name: string, public lang: string) {}
}

export class TestEmailTemplate {
  static readonly type = '[Emails] Test Email Template';

  constructor(
    public group: string,
    public name: string,
    public lang: string,
    public email: string,
    public isEndToEnd: boolean
  ) {}
}
