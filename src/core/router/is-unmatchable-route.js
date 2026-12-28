import { pathExists, nameExists } from './path'

export function isUnmatchableRoute(route) {
  // Vue Router gives unmatched named routes a fallback path of '/'.
  if (route.name ? nameExists(route.name) : pathExists(route.path)) {
    return false
  }

  return route.matched.length === 0
}
