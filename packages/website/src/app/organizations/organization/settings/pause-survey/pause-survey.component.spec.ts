import {ComponentFixture, TestBed} from '@angular/core/testing';
import {expect} from '@jest/globals';
import {PauseSurveyComponent} from './pause-survey.component';

describe('PauseSurveyComponent', () => {
  let component: PauseSurveyComponent;
  let fixture: ComponentFixture<PauseSurveyComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [PauseSurveyComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(PauseSurveyComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
