import {Template} from '@pma/shared/types/template';

export class StreamTemplates {
  static readonly type = '[Templates] Stream Templates';
}

export class AddTemplate {
  static readonly type = '[Reports] Add Report Template Defintion';

  constructor(public template: Template) {}
}

export class UpdateTemplate {
  static readonly type = '[Reports] Update Report Template Definition';

  constructor(public id: string, public template: Template) {}
}

export class RemoveTemplate {
  static readonly type = '[Reports] delete Report Template Definition';

  constructor(public id: string) {}
}
