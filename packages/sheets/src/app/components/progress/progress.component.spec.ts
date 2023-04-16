import {ComponentFixture, TestBed} from '@angular/core/testing';
import {AppModule} from '../../app.module';
import {expect, describe, beforeEach, it} from '@jest/globals';
import {ProgressComponent} from './progress.component';

describe('AppModule', () => {
  let component: AppModule;
  let fixture: ComponentFixture<AppModule>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [AppModule],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(AppModule);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
