import {getUtmParams} from './utm';

describe('utm', () => {
  it('should parse utm parameters from url', async () => {
    const url =
      'https://something.com?a=1&utm_source=source2&utm_medium=medium3&utm_campaign=campaign4&utm_content=content5&utm_term=term6';
    expect(getUtmParams(url)).toEqual({
      source: 'source2',
      medium: 'medium3',
      campaign: 'campaign4',
      content: 'content5',
      term: 'term6',
    });
  });

  it('should parse partial utm parameters from url', async () => {
    const url = 'https://something.com?a=1&utm_source=source2&utm_medium=medium3';
    expect(getUtmParams(url)).toEqual({
      source: 'source2',
      medium: 'medium3',
    });
  });

  it('should not parse empty url', async () => {
    const url = '';
    expect(getUtmParams(url)).toEqual({});
  });
});
