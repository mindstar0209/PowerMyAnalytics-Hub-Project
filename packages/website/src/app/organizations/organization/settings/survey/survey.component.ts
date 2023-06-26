import {Component, Inject, OnInit} from '@angular/core';
import {MatDialogRef, MAT_DIALOG_DATA} from '@angular/material/dialog'; // for dropdown/radio buttons versions - delete before merge
import {FormBuilder, FormGroup, Validators, FormControl} from '@angular/forms';

@Component({
  selector: 'app-survey',
  templateUrl: './survey.component.html',
  styleUrls: ['./survey.component.scss'],
})
export class SurveyComponent implements OnInit {
  userResponse = {
    reason: '',
    dataSources: false,
    dataDestinations: false,
    features: false,
    issues: false,
    expensive: false,
    difficult: false,
  };
  surveyForm: FormGroup;
  initialState = {};
  isFormStateChanged = false;
  constructor(private fb: FormBuilder, public dialogRef: MatDialogRef<SurveyComponent>) {}
  ngOnInit(): void {
    this.surveyForm = new FormGroup({
      noInterest: new FormControl(false),
      developOwn: new FormControl(false),
      movingService: new FormControl(false),
      userLeft: new FormControl(false),
      other: new FormControl(false),
      adverity: new FormControl(false),
      funnel: new FormControl(false),
      supermetrics: new FormControl(false),
      otherCompetitor: new FormControl(false),
      otherReason: new FormControl(''),
      otherCompetitorReason: new FormControl(''),
      skip: new FormControl(false),
      // Add other form controls as needed
    });
    this.initialState = this.surveyForm.value;
    this.surveyForm.valueChanges.subscribe(() => {
      this.checkIfFormStateChanged();
    });
    // this is survey form for dropdown/radio buttons versions - delete before merge
    // this.surveyForm = this.fb.group({
    //   reason: ['', Validators.required],
    //   competitor: [''],
    //   otherReason: [''],
    //   checkboxes: this.fb.group({
    //     dataSources: [false],
    //     newDataSource: [''],
    //     dataDestinations: [false],
    //     features: [false],
    //     issues: [false],
    //     supportTicket: [''],
    //     expensive: [false],
    //     budget: [''],
    //     difficult: [false],
    //     supportTicket2: ['']
    //   })
    // });
  }
  checkIfFormStateChanged() {
    // Compare the current state of the form with the initial state
    const currentState = this.surveyForm.value;
    for (const key in this.initialState) {
      if (this.initialState[key] !== currentState[key]) {
        this.isFormStateChanged = true;
        return;
      }
    }
    this.isFormStateChanged = false;
  }
  onSubmit(): void {
    console.log(this.surveyForm.value);
    // alert(`${JSON.stringify(this.surveyForm.value)}`);
    this.dialogRef.close(this.surveyForm.value);
    // add here the cancel subscription method for zoho desk - ask chris for help
  }
}
