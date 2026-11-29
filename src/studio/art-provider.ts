// Art provider — the seam between the Studio and an image-generation vendor, mirroring
// drive.ts (interface + concrete impl + keyless stub + lazy getProvider() singleton).
//
// Contract: generate(prompt) → RAW image bytes (a Buffer), exactly like drive's
// getContent(). The provider is dumb on purpose — it does NOT know what a "sprite" is.
// All image semantics (magic-byte validation, resize to 256², metadata strip, PNG)
// live in image.ts (reencodeToSprite), shared with the upload path. So both paths
// converge: bytes → reencodeToSprite → setSpriteImg.
//
// Real generation requires BOTH a key and the explicit enable flag; otherwise the
// keyless StubArtProvider runs, so the whole pipeline is testable offline.
//
// VENDOR CHOICE (2026-11-29): OpenAI's Image API, not Gemini. Google's Gemini API
// terms forbid use in any app "directed towards or is likely to be accessed by
// individuals under the age of 18" — the Studio is built for a 9-year-old. OpenAI's
// Services Agreement instead requires parent/guardian consent for minors, which the
// parent running this service provides. Re-check both before swapping vendors.

import sharp from 'sharp';
import { config } from '../config';

export interface ArtProvider {
  generate(prompt: string): Promise<Buffer>;
}

// The vendor refused the prompt or its output on content grounds. User-correctable
// ("try another idea"), never retried, and the route refunds the daily budget.
export class ArtBlocked extends Error {}

// The vendor answered with an HTTP error, so nothing was generated or billed: the
// route refunds the daily budget. Timeouts, network errors and unreadable 200s are
// deliberately NOT this class — the image may have been made and billed, so those
// keep their budget slot (the cap must never undercount real spend). The message is
// ours (status + error code), so it is safe to log.
export class ArtRequestFailed extends Error {}

const OPENAI_IMAGES_URL = 'https://api.openai.com/v1/images/generations';
// The docs say complex prompts "may take up to 2 minutes"; don't hang a kid past that.
const GENERATE_TIMEOUT_MS = 120_000;

class OpenAIArtProvider implements ArtProvider {
  constructor(private apiKey: string) {}

  // NOTE: only reachable once KB sets OPENAI_API_KEY + STUDIO_ART_ENABLED=1, so it
  // cannot be exercised in keyless dev — verify it on the first real key. The request
  // fields are from the live Image API guide (2026-11-29). quality "low" is plenty:
  // the result is downscaled to a 256² sprite. background "transparent" gives the
  // sprite real alpha, so it sits on the game background (replaces the planned
  // chroma-key). moderation "auto" is the vendor's default, stricter, filter — set
  // explicitly so nobody "tunes" it to "low" without seeing this comment.
  async generate(prompt: string): Promise<Buffer> {
    const res = await fetch(OPENAI_IMAGES_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: config.artImageModel,
        prompt,
        n: 1,
        size: '1024x1024',
        quality: 'low',
        background: 'transparent',
        output_format: 'png',
        moderation: 'auto',
      }),
      signal: AbortSignal.timeout(GENERATE_TIMEOUT_MS),
    });

    const json = (await res.json().catch(() => null)) as {
      data?: { b64_json?: string }[];
      usage?: unknown;
      error?: { type?: string; code?: string };
    } | null;

    if (!res.ok) {
      // error.code is the documented stable discriminator; moderation_blocked (and any
      // image_generation_user_error) means "change the prompt", not "retry".
      const code = json?.error?.code;
      if (code === 'moderation_blocked' || json?.error?.type === 'image_generation_user_error') {
        throw new ArtBlocked(code || 'blocked');
      }
      // Log status + code only — never the response body or the key.
      throw new ArtRequestFailed(`OpenAI image request failed: ${res.status}${code ? ` (${code})` : ''}`);
    }

    // Token usage → per-image cost (output $/1M on the pricing page). Logged so the
    // first real calls give us measured cost instead of an estimate.
    if (json?.usage) console.log('[studio] art usage:', JSON.stringify(json.usage));

    const b64 = json?.data?.[0]?.b64_json;
    if (typeof b64 !== 'string' || !b64) throw new Error('OpenAI returned no image');
    return Buffer.from(b64, 'base64');
  }
}

class StubArtProvider implements ArtProvider {
  // Keyless dev: a solid magenta square so the generate→re-encode→render pipeline is
  // visibly exercised end-to-end without spending a cent. reencodeToSprite re-encodes it.
  async generate(_prompt: string): Promise<Buffer> {
    return sharp({ create: { width: 64, height: 64, channels: 4, background: { r: 255, g: 43, b: 214, alpha: 1 } } })
      .png()
      .toBuffer();
  }
}

// True when real generation is OFF (keyless or flag unset) — the /draw route uses this
// to skip the paid global budget gate (the stub is free) and to label the dev mode.
export function isStubArt(): boolean {
  return !(config.openaiApiKey && config.artEnabled);
}

let provider: ArtProvider | null = null;
export function getArtProvider(): ArtProvider {
  if (provider) return provider;
  if (config.openaiApiKey && !config.artEnabled) {
    console.warn('[studio] OPENAI_API_KEY is set but STUDIO_ART_ENABLED != 1 — drawing uses the free stub');
  }
  provider = isStubArt() ? new StubArtProvider() : new OpenAIArtProvider(config.openaiApiKey);
  return provider;
}
