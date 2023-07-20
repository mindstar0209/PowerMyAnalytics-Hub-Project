import {Component, OnInit, OnDestroy, Inject} from '@angular/core';
import {MatDialog, MatDialogRef, MAT_DIALOG_DATA} from '@angular/material/dialog';
import {FormControl, FormGroup} from '@angular/forms';
import {FeedbackService} from '@core/services/http-feeback/feedback.service';
import {HttpErrorsService} from '@core/services/http-errors/http-errors.service';

@Component({
  selector: 'app-survey',
  templateUrl: './survey.component.html',
  styleUrls: ['./survey.component.scss'],
})
export class SurveyComponent implements OnInit, OnDestroy {
  surveyForm: FormGroup;
  initialState = {};
  isFormStateChanged = false;
  selectedValues = [];
  isAdmin = this.data.admin;
  surveyReported = false;
  constructor(
    private service: FeedbackService,
    private httpErrorsService: HttpErrorsService,
    public dialogRef: MatDialogRef<SurveyComponent>,
    public diag: MatDialog,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {}

  ngOnInit(): void {
    this.surveyForm = new FormGroup({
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
      newDataSource: new FormControl(''),
      supportTicket: new FormControl(''),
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
    console.log('selectedValues', this.selectedValues);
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
      Radio: '',
      Radio2: '',
      Checkbox: [],
      Radio3: '',
      Radio1: '',
      MultiLine: '',
    };

    response.Radio = formValues.reason;
    if (formValues.movingToCompetitor) {
      response.Radio2 = formValues.otherCompetitor || formValues.movingToCompetitor;
    } else if (formValues.reason.includes('Other')) {
      response.Radio = formValues.otherReason ? formValues.otherReason : 'Other';
    }

    response.Checkbox = this.selectedValues;
    console.log(
      'response',
      formValues.noDataSources,
      formValues.issuesOrErrors,
      this.selectedValues,
      response.Checkbox
    );
    response.Radio3 = formValues.newDataSource ? 'Yes' : 'No';
    response.Radio1 = formValues.supportTicket ? 'Yes' : 'No';
    console.log('response 2', formValues.noDataSources, formValues.issuesOrErrors);

    if (formValues.pricey) {
      response.MultiLine = formValues.priceyReason;
    }

    return response;
  }
  async onSubmit() {
    const feedbackData = this.transformSurveyFormValues();
    this.surveyReported = true;
    console.log('feedbackData', feedbackData);
    try {
      if ((await this.service.sendSurveyFeedback(feedbackData)) === 'Survey reported with success') {
        console.log('Survey reported with success -true');
      }
      await this.dialogRef.close(this.surveyReported);
    } catch (error) {
      this.surveyReported = false;
      throw error;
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
