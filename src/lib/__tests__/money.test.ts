import { expect, it } from 'vitest';
import { formatMoney, parseMoney, toAmountText } from '../money';

it.each([
  ['8.99', 899],
  ['1,250.5', 125050],
  [' 12 ', 1200],
  ['0.07', 7],
  ['', null],
  ['8.999', null],
  ['-5', null],
  ['1e3', null],
  ['eight', null]
])('reads %j as %s cents', (text, cents) => expect(parseMoney(text)).toBe(cents));

it('shows cents as money', () => {
  expect(formatMoney(125050, 'USD')).toBe('$1,250.50');
  expect(toAmountText(7)).toBe('0.07');
});
