import { handlers } from '../server/index.js'

export const GET = (req: Request) => handlers.listSamples(req)
export const POST = (req: Request) => handlers.addSample(req)
export const PATCH = (req: Request) => handlers.updateSample(req)
