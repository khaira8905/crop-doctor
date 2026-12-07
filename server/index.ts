/** The API as deployed: settings come from the Vercel project's environment variables. */
import { claudeOpinion, DEFAULT_CLAUDE_MODEL } from './claude.js'
import { makeHandlers } from './handlers.js'
import { memoryStore, supabaseStore, type SampleStore } from './store.js'

const env = (name: string) => process.env[name]?.trim() || undefined
const supabaseKey = () => env('SUPABASE_SECRET_KEY') ?? env('SUPABASE_SERVICE_ROLE_KEY')

let store: SampleStore | null = null

export const handlers = makeHandlers({
  fieldCode: () => env('FIELD_TEST_CODE'),
  storeConfigured: () => env('FIELD_STORE') === 'memory' || Boolean(env('SUPABASE_URL') && supabaseKey()),
  store: () => (store ??= env('FIELD_STORE') === 'memory' ? memoryStore() : supabaseStore(env('SUPABASE_URL')!, supabaseKey()!)),
  claude: () => {
    const apiKey = env('ANTHROPIC_API_KEY')
    if (!apiKey) return null
    const model = env('CLAUDE_MODEL') ?? DEFAULT_CLAUDE_MODEL
    return (photo, crop) => claudeOpinion(photo, crop, { apiKey, model })
  },
})
