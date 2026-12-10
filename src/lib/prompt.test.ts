import { describe, expect, it } from 'vitest';

import { formatPrompt } from './prompt';

describe('formatPrompt', () => {
  it('splits a one-line dialogue into speaker lines', () => {
    expect(
      formatPrompt(
        'Read the dialogue. Tom: Is this your house? Anna: No, it is not. Tom: Is Mia a friend of yours? Anna: Yes.',
      ),
    ).toBe(
      [
        'Read the dialogue.',
        'Tom: Is this your house?',
        'Anna: No, it is not.',
        'Tom: Is Mia a friend of yours?',
        'Anna: Yes.',
      ].join('\n'),
    );
  });

  it('keeps the line breaks written by the model', () => {
    expect(formatPrompt('Read the dialogue.\nTom: Hi.\nAnna: Hello.')).toBe(
      'Read the dialogue.\nTom: Hi.\nAnna: Hello.',
    );
  });

  it('leaves a normal sentence with one colon alone', () => {
    expect(formatPrompt('Choose the correct option: present simple or present continuous.')).toBe(
      'Choose the correct option: present simple or present continuous.',
    );
  });

  it('leaves a short prompt alone', () => {
    expect(formatPrompt('Write two sentences.')).toBe('Write two sentences.');
  });
});
