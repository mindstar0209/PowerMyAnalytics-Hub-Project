import firebase from 'firebase/compat/app';

export class ShowLogsDialog {
  static readonly type = '[Logs] Show Logs Dialog';

  constructor(public ref: firebase.firestore.DocumentReference) {
  }
}


export class StreamLogs {
  static readonly type = '[Logs] Stream Logs';

  constructor(public entityPath: string) {
  }
}


export class ResetLogs {
  static readonly type = '[Logs] Reset Logs';

  constructor() {
  }
}
