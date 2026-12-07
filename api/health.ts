import { handlers } from '../server/index.js'

export const GET = (req: Request) => handlers.health(req)
