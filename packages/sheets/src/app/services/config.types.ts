
// Scheduled refresh email configuration

export interface EmailConfig {
  isEmail: boolean;
  isEmailOnError: boolean;
  toEmailCsv: string;
  toEmailErrorCsv: string;
  subject: string;
  body: string;
  bodyHtml: string;
  senderName: string;
  replyTo: string;
  cc: string;
  bcc: string;
  sheet: string;
  attachmentType: string;
  attachmentFilename: string;
  attachmentOptionSheetLink: boolean;
  attachmentOptionPortrait: boolean;
  attachmentOptionFitWidth: boolean;
  attachmentOptionGridLines: boolean;
}
