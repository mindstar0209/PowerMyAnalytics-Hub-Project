import {Component, OnInit, OnDestroy, Inject} from '@angular/core';
import {MatDialog, MatDialogRef, MAT_DIALOG_DATA} from '@angular/material/dialog';
import {FormControl, FormGroup} from '@angular/forms';
import {FeedbackService} from '@core/services/http-feeback/feedback.service';
import {HttpErrorsService} from '@core/services/http-errors/http-errors.service';

@Component({
  selector: 'app-exit-survey',
  templateUrl: './exit-survey.component.html',
  styleUrls: ['./exit-survey.component.scss'],
})
export class ExitSurveyComponent implements OnInit, OnDestroy {
  surveyForm: FormGroup;
  initialState = {};
  isFormStateChanged = false;
  selectedValues = [];
  isAdmin = this.data.admin;
  surveyReported = false;
  constructor(
    private service: FeedbackService,
    private httpErrorsService: HttpErrorsService,
    public dialogRef: MatDialogRef<ExitSurveyComponent>,
    public diag: MatDialog,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {}

  ngOnInit(): void {
    this.surveyForm = new FormGroup({
      mistake: new FormControl(''),
      reason: new FormControl(''),
      competitor: new FormControl(''),
      otherReason: new FormControl(''),
      movingService: new FormControl(''),
      movingToCompetitor: new FormControl(''),
      otherCompetitor: new FormControl(''),
      pricey: new FormControl(false),
      priceyReason: new FormControl(''),
      noFeatures: new FormControl(false),
      noDataSources: new FormControl(false),
      issuesOrErrors: new FormControl(false),
      noDataDestinations: new FormControl(false),
      difficult: new FormControl(false),
      supportTicket: new FormControl(''),
      requestMoreDataSources: new FormControl(''),
    });
    this.initialState = this.surveyForm.value;
    this.surveyForm.get('reason').valueChanges.subscribe(value => {
      if (value !== 'movingService') {
        this.surveyForm.get('movingService').reset();
      }
      if (value !== 'movingService') {
        this.surveyForm.get('movingToCompetitor').reset();
        this.surveyForm.get('movingToCompetitor').markAsPristine();
        this.surveyForm.get('movingToCompetitor').markAsUntouched();
        this.surveyForm.get('otherCompetitor').reset();
        this.surveyForm.get('otherCompetitor').markAsPristine();
        this.surveyForm.get('otherCompetitor').markAsUntouched();
      }
      if (value !== 'other') {
        this.surveyForm.get('otherReason').reset();
        this.surveyForm.get('otherReason').markAsPristine();
        this.surveyForm.get('otherReason').markAsUntouched();
      }
    });
    this.surveyForm.get('reason').valueChanges.subscribe(() => {
      this.isFormStateChanged = true;
    });
    this.surveyForm.get('competitor').valueChanges.subscribe(() => {
      this.isFormStateChanged = true;
    });
    this.surveyForm.get('otherReason').valueChanges.subscribe(() => {
      this.isFormStateChanged = true;
    });
    this.surveyForm.get('movingService').valueChanges.subscribe(() => {
      this.isFormStateChanged = true;
    });
    this.surveyForm.get('movingToCompetitor').valueChanges.subscribe(() => {
      this.isFormStateChanged = true;
    });
  }
  onCheckboxChange(value: string, whichRadioButton?) {
    this.selectedValues.push(value);
    if (whichRadioButton) {
      if (whichRadioButton === '3') {
        this.surveyForm.get('newDataSource').setValue(value);
      }
      if (whichRadioButton === '1') {
        this.surveyForm.get('supportTicket').setValue(value);
      }
    }
  }
  transformSurveyFormValues(): any {
    const formValues = this.surveyForm.value;

    const response = {
      Checkbox: [], // checkboxes
      MultiLine: '', // budget
      MultiLine1: '', // more sources
      Radio: '', // first radio
      Radio2: '', // moving other service
      Radio1: '', // boolean submit ticket
      SingleLine: this.data.subId,
    };

    response.Radio = formValues.reason;
    if (formValues.movingToCompetitor) {
      response.Radio2 = formValues.otherCompetitor || formValues.movingToCompetitor;
    } else if (formValues.reason.includes('Other')) {
      response.Radio = formValues.otherReason ? formValues.otherReason : 'Other';
    }

    response.Checkbox = this.selectedValues;
    response.Radio1 = formValues.supportTicket;

    if (formValues.pricey) {
      response.MultiLine = formValues.priceyReason;
    }
    if (formValues.noDataSources) {
      response.MultiLine1 = formValues.requestMoreDataSources;
    }

    return response;
  }
  async onSubmit() {
    const feedbackData = {
      data: this.transformSurveyFormValues(),
      surveyType: 'exitSurvey',
    };
    this.surveyReported = true;
    try {
      await this.service.sendSurveyFeedback(feedbackData);
      await this.dialogRef.close(this.surveyReported);
    } catch (error) {
      this.dialogRef.close(this.surveyReported);
    }
  }
  adminCancel() {
    this.dialogRef.close('adminCancel');
  }
  ngOnDestroy() {
    setTimeout(() => {
      this.dialogRef.close(this.surveyReported);
    }, 250);
  }
}
