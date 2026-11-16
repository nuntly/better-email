import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { NuntlyProvider } from './nuntly';
import type { EmailMessage } from '../types';

const message: EmailMessage = {
  to: 'alice@example.com',
  subject: 'Hello',
  html: '<p>Hello</p>',
  text: 'Hello',
  tags: [{ name: 'type', value: 'test' }],
};

function jsonResponse(status: number, body: unknown, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...headers },
  });
}

async function requestOf(call: unknown[]): Promise<{ url: string; headers: Headers; body: Record<string, unknown> }> {
  const [input, init] = call as [RequestInfo | URL, RequestInit | undefined];
  const request = new Request(input, init);
  const text = await request.text();
  return { url: request.url, headers: request.headers, body: text ? JSON.parse(text) : {} };
}

describe('NuntlyProvider', () => {
  let fetchSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends POST to /emails with Bearer auth and correct body', async () => {
    fetchSpy.mockResolvedValue(jsonResponse(202, { data: { id: 'em_123', status: 'queued' } }));

    const provider = new NuntlyProvider({ apiKey: 'ntly_key', from: 'Test <test@example.com>' });
    await provider.send(message);

    expect(fetchSpy).toHaveBeenCalledOnce();
    const { url, headers, body } = await requestOf(fetchSpy.mock.calls[0]);
    expect(url).toBe('https://api.nuntly.com/emails');
    expect(headers.get('authorization')).toBe('Bearer ntly_key');
    expect(body.from).toBe('Test <test@example.com>');
    expect(body.to).toBe('alice@example.com');
    expect(body.subject).toBe('Hello');
    expect(body.html).toBe('<p>Hello</p>');
    expect(body.text).toBe('Hello');
    expect(body.tags).toEqual([{ name: 'type', value: 'test' }]);
    expect((body.headers as Record<string, string>)['X-Entity-Ref-ID']).toBeDefined();
  });

  it('returns messageId from response id', async () => {
    fetchSpy.mockResolvedValue(jsonResponse(202, { data: { id: 'em_456', status: 'queued' } }));

    const provider = new NuntlyProvider({ apiKey: 'key', from: 'a@b.com' });
    const result = await provider.send(message);
    expect(result.messageId).toBe('em_456');
  });

  it('sends several emails with the same provider', async () => {
    fetchSpy
      .mockResolvedValueOnce(jsonResponse(202, { data: { id: 'em_a', status: 'queued' } }))
      .mockResolvedValueOnce(jsonResponse(202, { data: { id: 'em_b', status: 'queued' } }));

    const provider = new NuntlyProvider({ apiKey: 'key', from: 'a@b.com' });
    expect((await provider.send(message)).messageId).toBe('em_a');
    expect((await provider.send(message)).messageId).toBe('em_b');
  });

  it('retries a transient failure with the same idempotency key and sends once', async () => {
    fetchSpy
      .mockResolvedValueOnce(jsonResponse(503, { error: 'unavailable' }, { 'retry-after': '0' }))
      .mockResolvedValueOnce(jsonResponse(202, { data: { id: 'em_789', status: 'queued' } }));

    const provider = new NuntlyProvider({ apiKey: 'key', from: 'a@b.com' });
    const result = await provider.send(message);

    expect(result.messageId).toBe('em_789');
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    const first = (await requestOf(fetchSpy.mock.calls[0])).headers.get('idempotency-key');
    const second = (await requestOf(fetchSpy.mock.calls[1])).headers.get('idempotency-key');
    expect(first).toBeTruthy();
    expect(second).toBe(first);
  });

  it('throws on a non-retryable error response without retrying', async () => {
    fetchSpy.mockResolvedValue(jsonResponse(422, { error: { message: 'Invalid payload' } }));

    const provider = new NuntlyProvider({ apiKey: 'key', from: 'a@b.com' });
    await expect(provider.send(message)).rejects.toMatchObject({ status: 422 });
    expect(fetchSpy).toHaveBeenCalledOnce();
  });

  it('uses custom baseUrl', async () => {
    fetchSpy.mockResolvedValue(jsonResponse(202, { data: { id: 'em_1', status: 'queued' } }));

    const provider = new NuntlyProvider({ apiKey: 'key', from: 'a@b.com', baseUrl: 'https://custom.api.com' });
    await provider.send(message);
    expect((await requestOf(fetchSpy.mock.calls[0])).url).toBe('https://custom.api.com/emails');
  });

  it('aborts an attempt that exceeds the timeout', async () => {
    fetchSpy.mockImplementation(
      (_input: unknown, init?: RequestInit) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
        }),
    );

    const provider = new NuntlyProvider({ apiKey: 'key', from: 'a@b.com', timeout: 5 });
    await expect(provider.send(message)).rejects.toThrow();
  }, 10_000);
});
