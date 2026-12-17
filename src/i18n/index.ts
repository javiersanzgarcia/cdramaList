import es from './es.json'

type Dict = Record<string, unknown>

const dict = es as Dict

function resolve(path: string): unknown {
  let current: unknown = dict
  for (const part of path.split('.')) {
    if (current == null || typeof current !== 'object') return undefined
    current = (current as Dict)[part]
  }
  return current
}

function interpolate(value: string, params?: Record<string, string | number>): string {
  if (!params) return value
  return value.replace(/\{\{(\w+)\}\}/g, (_, name: string) => {
    const param = params[name]
    return param === undefined ? '' : String(param)
  })
}

export function t(path: string, params?: Record<string, string | number>): string {
  const count = params?.count
  if (typeof count === 'number') {
    const plural = resolve(`${path}_${count === 1 ? 'one' : 'other'}`)
    if (typeof plural === 'string') return interpolate(plural, params)
  }

  const value = resolve(path)
  if (typeof value === 'string') return interpolate(value, params)
  return path
}
