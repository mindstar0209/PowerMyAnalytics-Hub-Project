import {ComponentFixture, TestBed} from '@angular/core/testing';
import {expect} from '@jest/globals';
import {ExitSurveyComponent} from './exit-survey.component';

describe('ExitSurveyComponent', () => {
  let component: ExitSurveyComponent;
  let fixture: ComponentFixture<ExitSurveyComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ExitSurveyComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ExitSurveyComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
