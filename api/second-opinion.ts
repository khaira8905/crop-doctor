import { handlers } from '../server/index.js'

export const POST = (req: Request) => handlers.secondOpinion(req)
