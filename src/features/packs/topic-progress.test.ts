import { describe, expect, it } from 'vitest';

import { topicStatus } from './topic-progress';

describe('topicStatus', () => {
  it('labels low scores as weak instead of due', () => {
    expect(topicStatus(null)).toBe('new');
    expect(topicStatus(0)).toBe('weak');
    expect(topicStatus(39)).toBe('weak');
    expect(topicStatus(40)).toBe('developing');
    expect(topicStatus(90)).toBe('mastered');
    expect(topicStatus(0)).not.toBe('due');
  });
});
