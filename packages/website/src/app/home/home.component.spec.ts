import {ComponentFixture, TestBed, waitForAsync} from '@angular/core/testing';
import {ReCaptchaService} from 'angular-recaptcha3';
import {HomeComponent} from './home.component';

describe('HomeComponent', () => {
  let component: HomeComponent;
  let fixture: ComponentFixture<HomeComponent>;
  let recaptchaService: ReCaptchaService;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [HomeComponent],
    }).compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(HomeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should execute recaptcha on submit', () => {
    spyOn(recaptchaService, 'execute');
    component.onCaptchaResponse('response');
    expect(recaptchaService.execute).toHaveBeenCalled();
  });
});
