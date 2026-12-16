import {
  defaultFieldValues,
  firstMissingRequiredField,
  withFieldDefaults,
} from './dynamic-fields.component';
import { FormFieldDefinition } from '../../core/models/domain.models';

describe('dynamic field helpers', () => {
  const fields: FormFieldDefinition[] = [
    { key: 'subject2', label: 'Строка', type: 'text', required: true },
    { key: 'amount', label: 'Число', type: 'number', required: false, defaultValue: '5' },
    { key: 'agree', label: 'Согласие', type: 'checkbox', required: true, defaultValue: true },
    { key: 'when', label: 'Дата', type: 'date', required: false, defaultValue: '2026-01-01' },
  ];

  it('builds defaults with type conversion', () => {
    expect(defaultFieldValues(fields)).toEqual({ amount: 5, agree: true, when: '2026-01-01' });
    expect(withFieldDefaults(fields, { subject2: 'hi' })).toEqual({
      amount: 5,
      agree: true,
      when: '2026-01-01',
      subject2: 'hi',
    });
  });

  it('finds the first missing required field, including unchecked required checkbox', () => {
    expect(firstMissingRequiredField(fields, {})?.key).toBe('subject2');
    expect(firstMissingRequiredField(fields, { subject2: 'x', agree: false })?.key).toBe('agree');
    expect(firstMissingRequiredField(fields, { subject2: 'x', agree: true })).toBeNull();
  });
});
