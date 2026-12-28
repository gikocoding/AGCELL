import { analyzeImeiLuhn, makeValidImei } from './imei';

describe('IMEI Luhn', () => {
  it('validates known IMEIs', () => {
    expect(analyzeImeiLuhn('356938035643809').valid).toBe(true);
    expect(analyzeImeiLuhn('354829104736214').valid).toBe(true);
  });

  it('rejects IMEI with wrong check digit', () => {
    expect(analyzeImeiLuhn('356938035643806').valid).toBe(false);
  });

  it('computes check digit from 14 digits', () => {
    expect(makeValidImei('35693803564380')).toBe('356938035643809');
    expect(makeValidImei('35482910473621')).toBe('354829104736214');
  });

  it('pads short input with zeros', () => {
    expect(makeValidImei('123')).toBe('123000000000002');
  });
});
