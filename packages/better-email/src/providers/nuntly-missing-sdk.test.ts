import { describe, it, expect, vi } from 'vitest';
import { NuntlyProvider } from './nuntly';

vi.mock('@nuntly/sdk', () => {
  throw new Error("Cannot find package '@nuntly/sdk'");
});

describe('NuntlyProvider without @nuntly/sdk installed', () => {
  it('constructs without loading the SDK and rejects the send with an install hint', async () => {
    const provider = new NuntlyProvider({ apiKey: 'key', from: 'a@b.com' });
    await expect(
      provider.send({ to: 'alice@example.com', subject: 'Hello', html: '<p>Hello</p>', text: 'Hello' }),
    ).rejects.toThrow('NuntlyProvider requires @nuntly/sdk');
  });
});
