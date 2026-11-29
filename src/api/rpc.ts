import type { ApiCtx } from './context'

export type Handler = (ctx: ApiCtx | null, ...args: unknown[]) => Promise<unknown>

const registry = new Map<string, Handler>()

export function registerHandlers(module: string, handlers: Record<string, Handler>) {
  for (const [fn, handler] of Object.entries(handlers)) {
    registry.set(`${module}.${fn}`, handler)
  }
}

export function getHandler(module: string, fn: string): Handler | undefined {
  return registry.get(`${module}.${fn}`)
}
