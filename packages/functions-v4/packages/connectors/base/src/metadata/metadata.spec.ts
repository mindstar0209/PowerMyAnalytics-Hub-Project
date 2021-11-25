import {Metadata, MetadataColor} from './metadata';

describe('MetadataColor', () => {
  it('should create', () => {
    const metadata = new MetadataColor('black', 'white');
    expect(metadata).toBeTruthy();
  });
});

describe('Metadata', () => {
  it('should create', () => {
    const metadata = new Metadata('type', 'Title');
    expect(metadata).toBeTruthy();
  });

  it('should set default options', () => {
    const metadata = new Metadata('type', 'Title');
    expect(metadata.logo).toBe('type/type');
    expect(metadata.websiteType).toBe('type');
  });

  it('should override logo path if specified', () => {
    const metadata = new Metadata('type', 'Title', undefined, {logo: 'test-path'});
    expect(metadata.logo).toBe('test-path');
    expect(metadata.websiteType).toBe('type');
  });

  it('should override websiteType if specified', () => {
    const metadata = new Metadata('type', 'Title', undefined, {websiteType: 'website-type'});
    expect(metadata.logo).toBe('type/type');
    expect(metadata.websiteType).toBe('website-type');
  });
});
