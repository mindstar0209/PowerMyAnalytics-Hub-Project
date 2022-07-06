import * as expect from 'expect';
import {isRedundant} from './is-redundant';

describe('Is Redundant', () => {
  it(`undefined value should be redundant`, () => {
    const value = undefined;

    expect(isRedundant(value)).toBeTruthy();
  });

  it(`null value should be redundant`, () => {
    const value = null;

    expect(isRedundant(value)).toBeTruthy();
  });

  it(`empty string value should be redundant`, () => {
    const value = '';

    expect(isRedundant(value)).toBeTruthy();
  });

  it(`zero value should not be redundant`, () => {
    const value = 0;

    expect(isRedundant(value)).not.toBeTruthy();
  });
});
