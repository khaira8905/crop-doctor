/**
 * An automatic second opinion from Claude on a field-test photo, for comparison only: the farmer
 * never sees it as advice. Same question as the one testers paste into other AI apps.
 */
import Anthropic from '@anthropic-ai/sdk'
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod'
import * as z from 'zod/v4'
import type { CropId } from '../src/data/catalog.js'
import { answersForCrop, comparisonPrompt } from '../src/lib/fieldPrompt.js'
import type { Opinion } from '../src/lib/fieldTest.js'

export const DEFAULT_CLAUDE_MODEL = 'claude-opus-5-5'

/** An error with the HTTP status the API should answer with. */
export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

export async function claudeOpinion(photoJpeg: Uint8Array, crop: CropId, opts: { apiKey: string; model: string }): Promise<Opinion> {
  const client = new Anthropic({ apiKey: opts.apiKey })
  const answers = answersForCrop(crop) as [string, ...string[]]
  const Answer = z.object({
    answer: z.enum(answers),
    confidence: z.enum(['high', 'medium', 'low']),
    reason: z.string(),
  })
  let response
  try {
    response = await client.messages.parse({
      model: opts.model,
      max_tokens: 8000,
      messages: [{
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: Buffer.from(photoJpeg).toString('base64') } },
          {
            type: 'text',
            text: `${comparisonPrompt(crop)}\n\nPut the id in "answer", how sure you are in "confidence", and the one or two sentences in "reason".`,
          },
        ],
      }],
      output_config: { format: zodOutputFormat(Answer) },
    })
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError) {
      throw new HttpError(502, 'The Claude API key was refused. Check ANTHROPIC_API_KEY in the Vercel project.')
    }
    if (err instanceof Anthropic.RateLimitError) throw new HttpError(429, 'Claude is busy or the API limit was reached. Try again in a minute.')
    if (err instanceof Anthropic.APIError) throw new HttpError(502, `Claude API error ${err.status ?? ''}: ${err.message}`)
    throw err
  }
  if (response.stop_reason === 'refusal') throw new HttpError(502, 'Claude declined to answer for this photo.')
  const out = response.parsed_output
  if (!out) throw new HttpError(502, `Claude gave no usable answer (stop reason: ${response.stop_reason}).`)
  return {
    class: out.answer as Opinion['class'],
    text: out.reason.slice(0, 2000),
    confidence: out.confidence,
    model: opts.model,
    at: new Date().toISOString(),
  }
}
