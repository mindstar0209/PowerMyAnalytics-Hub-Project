import {Component, ElementRef, OnInit, ViewChild} from '@angular/core';
import {Select, Store} from '@ngxs/store';
import {Observable} from 'rxjs';
import {filter, map, takeUntil, tap} from 'rxjs/operators';
import {MatTableDataSource} from '@angular/material/table';
import {MatSort} from '@angular/material/sort';
import {MatPaginator} from '@angular/material/paginator';
import {MatSnackBar} from '@angular/material/snack-bar';
import {BaseComponent} from '@shared/components/base/base.component';
import {DeleteEmailTemplate, TestEmailTemplate, UpdateEmailTemplate} from '@store/emails/emails.actions';
import {EmailsStateModel, EmailTemplate, EmailTemplates} from '@store/emails/emails.state';
import {UserModel} from '@pma/shared/types/user';
import {ProgressComponent} from 'src/app/components/progress/progress.component';
import {MatDialog, MatDialogRef} from '@angular/material/dialog';

interface EmailTemplateExtended extends EmailTemplate {
  group: string;
  name: string;
  language: string;
  tokensList: string[];
}

@Component({
  selector: 'app-emails',
  templateUrl: './emails.component.html',
  styleUrls: ['./emails.component.scss'],
})
export class EmailsComponent extends BaseComponent implements OnInit {
  @Select(state => state.emails) emailsState$: Observable<EmailsStateModel>;
  @Select(state => state.auth.user) user$: Observable<UserModel>;

  loaderDialog: MatDialogRef<ProgressComponent>;

  @ViewChild(MatPaginator, {static: false}) paginator: MatPaginator;
  @ViewChild(MatSort, {static: false}) sort: MatSort;
  @ViewChild('inputClone', {static: false}) inputClone: ElementRef;
  @ViewChild('inputTest', {static: false}) inputTest: ElementRef;

  displayedColumns: string[] = [
    'action',
    'name',
    'template',
    'subject',
    'titleText',
    'subtitleHtml',
    'footerHtml',
    'buttonText',
    'buttonUrl',
    'isHubNotification',
    'hubNotification',
    'tokens',
  ];
  dataSource: MatTableDataSource<EmailTemplateExtended>;
  data: EmailTemplateExtended[] = [];

  group = 'all';
  groups: string[] = [];
  language = 'en';
  languages: string[] = [];
  search = '';

  isAdmin = false;
  nameEditing = '';
  testEndToEnd = false;

  constructor(private store: Store, private snackBar: MatSnackBar, private dialog: MatDialog) {
    super();
  }

  ngOnInit(): void {
    this.loaderDialog = this.dialog.open(ProgressComponent, {
      disableClose: true,
      panelClass: 'custom-loading-dialog',
    });
    // Get email templates
    this.emailsState$
      .pipe(
        filter(Boolean),
        tap((emailsData: EmailsStateModel) => {
          // console.log('Email template data received', emailsData);

          this.data = [];
          this.groups = ['all'];
          this.languages = [];

          // Build an array of EmailTemplateExtended from the nested Firestore data
          if (emailsData.templates) {
            Object.keys(emailsData.templates).map(group => {
              const groupData = emailsData.templates[group];
              this.groups.push(group);

              Object.keys(groupData).map(name => {
                const templateData = groupData[name];

                Object.keys(templateData).map(lang => {
                  const langData = templateData[lang];
                  if (this.languages.indexOf(lang) === -1) {
                    this.languages.push(lang);
                  }

                  const template = {
                    group,
                    name,
                    language: lang,
                    ...langData,
                  } as EmailTemplateExtended;

                  // Create array of tokens
                  if (langData.tokens) {
                    template.tokensList = langData.tokens.replace(/\s+/g, '').split(',');
                  }

                  // console.log('Email template:', template);
                  this.data.push(template);
                });
              });
            });
          }

          // console.log('Email templates', this.data);
          this.updateTable();
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    // Check if user is admin
    this.user$
      .pipe(
        filter(Boolean),
        map((user: UserModel) => Boolean(user.isAdmin)),
        tap(isAdmin => (this.isAdmin = isAdmin)),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();
    this.loaderDialog.close();
  }

  get getFilteredTemplates() {
    let templatesFiltered = this.data;

    // Filter on group
    templatesFiltered = templatesFiltered.filter(t => this.group === 'all' || t.group === this.group);

    // Filter on search string
    if (this.search !== '') {
      const cleanFilter = this.search.toLowerCase();

      templatesFiltered = templatesFiltered.filter(d =>
        [d.template, d.subject, d.titleText, d.subtitleHtml, d.footerHtml, d.hubNotification].some(
          s => s.toLowerCase().indexOf(cleanFilter) > -1
        )
      );
    }

    return templatesFiltered;
  }

  updateTable() {
    this.dataSource = new MatTableDataSource(this.getFilteredTemplates);
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  editTemplate(name: string) {
    if (this.nameEditing === name) {
      this.nameEditing = '';
    } else {
      this.nameEditing = name;
    }
  }

  deleteTemplate(template: any) {
    // console.log('Delete template', template.group, template.name, template.language);
    this.store.dispatch(new DeleteEmailTemplate(template.group, template.name, template.language));
    this.nameEditing = '';
  }

  cloneTemplate(template: any) {
    // Clone the template
    const name = (this.inputClone.nativeElement.value as string).trim();

    // Ensure name is unique
    if (name === '') {
      this.snackBar.open('Provide a name for the cloned template', null, {duration: 2000});
    } else if (this.data.find(d => d.name === name)) {
      this.snackBar.open('A template with that name already exists', null, {duration: 2000});
    } else {
      // console.log('Clone template', template.group, template.name, template.language, name);
      const templateClone = this.getTemplateForUpdate(template);
      this.store.dispatch(new UpdateEmailTemplate(template.group, name, template.language, templateClone));
      this.nameEditing = '';
    }
  }

  updateTemplate(template: any, field: string, value: any) {
    // Update template
    template[field] = value;
    const templateClone = this.getTemplateForUpdate(template);

    // console.log('Update template', template.name, field, value);
    this.store.dispatch(new UpdateEmailTemplate(template.group, template.name, template.language, templateClone));
    this.snackBar.open('The template was updated', null, {duration: 2000});
  }

  getTemplateForUpdate(template: any) {
    // Remove extended fields for update
    const templateClone = Object.assign({}, template);
    delete templateClone.group;
    delete templateClone.name;
    delete templateClone.language;
    delete templateClone.tokensList;

    return templateClone;
  }

  testTemplate() {
    // Test the template being edited
    const email = (this.inputTest.nativeElement.value as string).trim();
    const template = this.data.find(d => d.name === this.nameEditing);

    if (!template) {
      this.snackBar.open('Edit the template to test', null, {duration: 2000});
    } else if (email === '') {
      this.snackBar.open('Provide the email to send the test to', null, {duration: 2000});
    } else {
      // console.log('Test template', template.group, template.name, template.language, email, this.testEndToEnd);
      this.store.dispatch(
        new TestEmailTemplate(template.group, template.name, template.language, email, this.testEndToEnd)
      );
      this.snackBar.open('Sending email ...', null, {duration: 2000});
    }
  }
}
