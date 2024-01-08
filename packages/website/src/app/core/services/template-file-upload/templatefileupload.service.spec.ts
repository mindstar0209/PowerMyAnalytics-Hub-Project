import {TestBed} from '@angular/core/testing';

import {TemplateFileUploadService} from './templatefileupload.service';

describe('TemplateFileUploadService', () => {
  let service: TemplateFileUploadService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TemplateFileUploadService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
