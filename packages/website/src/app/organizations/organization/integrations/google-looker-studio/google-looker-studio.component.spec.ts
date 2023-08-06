import {ComponentFixture, TestBed, waitForAsync} from '@angular/core/testing';
import expect from 'expect';
import {GoogleLookerStudioComponent} from './google-looker-studio.component';

describe('GoogleLookerStudioComponent', () => {
  let component: GoogleLookerStudioComponent;
  let fixture: ComponentFixture<GoogleLookerStudioComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [GoogleLookerStudioComponent],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(GoogleLookerStudioComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
