import type { Nuntly } from '@nuntly/sdk';
import type { EmailMessage, EmailProvider } from '../types';

export interface NuntlyProviderOptions {
  /** Nuntly API key. */
  apiKey: string;
  /** Default sender address (e.g. `"Acme <noreply@acme.com>"`). */
  from: string;
  /** Override the Nuntly API base URL. Defaults to `https://api.nuntly.com`. */
  baseUrl?: string;
  /** Timeout of each attempt in milliseconds. Defaults to `30_000` (30 s). */
  timeout?: number;
}

/**
 * Sends emails with the official `@nuntly/sdk` (an optional peer dependency),
 * which retries transient failures and reuses one idempotency key across the
 * retries of a send.
 *
 * ```ts
 * const provider = new NuntlyProvider({
 *   apiKey: process.env.NUNTLY_API_KEY!,
 *   from: 'Acme <noreply@acme.com>',
 * });
 * ```
 */
export class NuntlyProvider implements EmailProvider {
  private options: NuntlyProviderOptions;
  private client?: Nuntly;

  constructor(options: NuntlyProviderOptions) {
    this.options = options;
  }

  async send(message: EmailMessage): Promise<{ messageId?: string }> {
    const client = this.client ?? (this.client = await this.createClient());
    const email = await client.emails.send({
      from: this.options.from,
      to: message.to,
      subject: message.subject,
      html: message.html,
      text: message.text,
      tags: message.tags,
      headers: {
        'X-Entity-Ref-ID': crypto.randomUUID(),
      },
    });
    return { messageId: email.id };
  }

  // Imported on first send so the SDK stays an optional peer dependency.
  private async createClient(): Promise<Nuntly> {
    let sdk: typeof import('@nuntly/sdk');
    try {
      sdk = await import('@nuntly/sdk');
    } catch (cause) {
      throw new Error('NuntlyProvider requires @nuntly/sdk. Install it with `npm install @nuntly/sdk`.', { cause });
    }
    return new sdk.Nuntly({
      apiKey: this.options.apiKey,
      baseUrl: this.options.baseUrl ?? 'https://api.nuntly.com',
      timeout: this.options.timeout ?? 30_000,
    });
  }
}
