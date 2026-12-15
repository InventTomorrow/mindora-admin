import { describe, expect, it } from 'vitest';
import type { BookFormValues } from '../../schemas/book';
import { getChangedFields, listFields, mergeEdits } from '../book-values';

const base: BookFormValues = {
  title: 'Deep Work',
  subtitle: '',
  authorIds: ['author_1'],
  edition: '',
  isbn: '',
  language: 'en',
  primaryCategoryId: 'cat_focus',
  secondaryCategoryIds: [],
  tagIds: ['tag_deep-focus'],
  description: '',
  difficulty: '',
  audience: '',
  readingMinutes: undefined,
  assignedEditorId: ''
};

describe('getChangedFields', () => {
  it('compares lists by their contents', () => {
    expect(getChangedFields(base, { ...base, authorIds: ['author_1'] })).toEqual([]);
    expect(getChangedFields(base, { ...base, authorIds: ['author_2'] })).toEqual(['authorIds']);
  });

  it('notices a number that was cleared', () => {
    expect(getChangedFields({ ...base, readingMinutes: 90 }, base)).toEqual(['readingMinutes']);
  });
});

describe('listFields', () => {
  it('reads as a sentence', () => {
    expect(listFields(['title', 'isbn', 'tagIds'])).toBe('title, ISBN, and tags');
  });
});

describe('mergeEdits', () => {
  it('keeps the other person’s changes and adds mine', () => {
    const mine = { ...base, title: 'Deep Work, revised' };
    const theirs = { ...base, audience: 'Office workers', tagIds: [] };
    expect(mergeEdits(base, mine, theirs)).toEqual({ ...theirs, title: 'Deep Work, revised' });
  });

  it('uses mine where both changed the same field', () => {
    const merged = mergeEdits(base, { ...base, title: 'Mine' }, { ...base, title: 'Theirs' });
    expect(merged.title).toBe('Mine');
  });

  it('keeps a field I cleared empty', () => {
    const before = { ...base, readingMinutes: 90 };
    const merged = mergeEdits(before, { ...before, readingMinutes: undefined }, before);
    expect(merged.readingMinutes).toBeUndefined();
  });
});
