import {Component, OnInit, OnDestroy, Inject} from '@angular/core';
import {MatDialog, MatDialogRef, MAT_DIALOG_DATA} from '@angular/material/dialog';
import {FormControl, FormGroup} from '@angular/forms';
import {FeedbackService} from '@core/services/http-feeback/feedback.service';
import {HttpErrorsService} from '@core/services/http-errors/http-errors.service';

@Component({
  selector: 'app-pause.survey',
  templateUrl: './pause-survey.component.html',
  styleUrls: ['./pause-survey.component.scss'],
})
export class PauseSurveyComponent implements OnInit, OnDestroy {
  surveyForm: FormGroup;
  initialState = {};
  isFirstFormStateChanged = false;
  isSecondFormStateChanged = false;
  isFormSubmitable = false;
  isAdmin = this.data.admin;
  surveyReported = false;
  constructor(
    private service: FeedbackService,
    private httpErrorsService: HttpErrorsService,
    public dialogRef: MatDialogRef<PauseSurveyComponent>,
    public diag: MatDialog,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {}

  ngOnInit(): void {
    this.surveyForm = new FormGroup({
      reason: new FormControl(''),
      seasonality: new FormControl(''),
      financial: new FormControl(''),
      unsatisfactory: new FormControl(''),
      switched: new FormControl(''),
      unnecessary: new FormControl(''),
      otherReason: new FormControl(''),
      expectResume: new FormControl(''),
      lessThanThreeMonths: new FormControl(''),
      threeToSixMonths: new FormControl(''),
      moreThanSixMonths: new FormControl(''),
    });
    this.initialState = this.surveyForm.value;
    this.surveyForm.get('reason').valueChanges.subscribe(value => {
      if (value !== 'switched') {
        this.surveyForm.get('switched').reset();
      }
      if (value !== 'switched') {
        this.surveyForm.get('unnecessary').reset();
        this.surveyForm.get('unnecessary').markAsPristine();
        this.surveyForm.get('unnecessary').markAsUntouched();
        this.surveyForm.get('financial').reset();
        this.surveyForm.get('financial').markAsPristine();
        this.surveyForm.get('financial').markAsUntouched();
      }
      if (value !== 'other') {
        this.surveyForm.get('otherReason').reset();
        this.surveyForm.get('otherReason').markAsPristine();
        this.surveyForm.get('otherReason').markAsUntouched();
      }
    });
    this.surveyForm.get('expectResume').valueChanges.subscribe(value => {
      if (value !== 'lessThanThreeMonths') {
        this.surveyForm.get('lessThanThreeMonths').reset();
      }
      if (value !== 'lessThanThreeMonths') {
        this.surveyForm.get('threeToSixMonths').reset();
        this.surveyForm.get('threeToSixMonths').markAsPristine();
        this.surveyForm.get('threeToSixMonths').markAsUntouched();
        this.surveyForm.get('moreThanSixMonths').reset();
        this.surveyForm.get('moreThanSixMonths').markAsPristine();
        this.surveyForm.get('moreThanSixMonths').markAsUntouched();
      }
    });
    this.surveyForm.get('reason').valueChanges.subscribe(() => {
      this.isFirstFormStateChanged = true;
      if (this.isSecondFormStateChanged === true) {
        this.isFormSubmitable = true;
      }
    });
    this.surveyForm.get('expectResume').valueChanges.subscribe(() => {
      this.isSecondFormStateChanged = true;
      if (this.isFirstFormStateChanged === true) {
        this.isFormSubmitable = true;
      }
    });
  }
  transformSurveyFormValues(): any {
    const formValues = this.surveyForm.value;

    const response = {
      Radio: '',
      Radio2: '',
      SingleLine: this.data.subId,
    };

    response.Radio = formValues.reason === 'Other' ? formValues.otherReason : formValues.reason;
    response.Radio2 = formValues.expectResume;

    return response;
  }
  async onSubmit() {
    const feedbackData = {
      data: this.transformSurveyFormValues(),
      surveyType: 'pauseSurvey',
    };
    this.surveyReported = true;
    try {
      await this.service.sendSurveyFeedback(feedbackData);
      await this.dialogRef.close(this.surveyReported);
    } catch (error) {
      this.dialogRef.close(this.surveyReported);
    }
  }
  adminPause() {
    this.dialogRef.close('adminCancel');
  }
  ngOnDestroy() {
    setTimeout(() => {
      this.dialogRef.close(this.surveyReported);
    }, 250);
  }
}
