/* eslint-disable */
import { isDev } from '../utils/env'
import { warn } from '../utils/index'
import { retry } from '../utils/retry'
import { lazyLoadScript, lazyloadStyle } from '../utils/dom'
import { isArray, isFunction, isObject, isPromise } from '../utils/type'
import { getConfig, getVarName } from '../core/app/config'
import { getResource } from '../core/app/resources'

let cached = {}
const sandboxLoads = new Map()

/**
 * load 根据 prefix 加载 resources
 * @param {string} prefix
 */
export function load(prefix) {
  const { sandbox = getConfig().sandbox } = getConfig(prefix)
  if (sandbox === true) {
    if (!sandboxLoads.has(prefix)) {
      const pending = getEntries(prefix)
        .then((urls) => loadSandbox(urls, getVarName(prefix)))
        .catch((error) => {
          sandboxLoads.delete(prefix)
          throw error
        })
      sandboxLoads.set(prefix, pending)
    }
    return sandboxLoads.get(prefix)
  }

  return cached[prefix]
    ? Promise.resolve(cached[prefix])
    : getEntries(prefix).then((url) => {
        const resources = isFunction(url) ? url() : url

        try {
          if (isDev && isObject(resources) && !isArray(resources)) {
            return resources /* when local import('url') */
          } else {
            const result = install(
              (isArray(resources) ? resources : [resources]).filter(Boolean),
              getVarName(prefix)
            )

            if (isPromise(result)) {
              return result.then((module) => {
                return module && (cached[prefix] = module)
              })
            }
          }
        } catch (error) {
          throw new Error(error)
        }
      })
}

/**
 * getEntries 获取资源入口
 * @param {string} key
 */
const getEntries = (key) => {
  return Promise.resolve(getResource(key)).then((obj) => {
    return (
      (obj && obj[key]) ||
      warn(`The App key '${key}' cannot be found in ${JSON.stringify(obj)}`)
    )
  })
}

// Trusted single-file UMD only. Validate before loading any styles or scripts.
const loadSandbox = (resources, name) => {
  const urls = isArray(resources) ? resources : [resources]
  const hasExtension = (ext) => (url) =>
    typeof url === 'string' && url.split(/[?#]/)[0].endsWith(ext)
  const scripts = urls.filter(hasExtension('.js'))
  const styles = urls.filter(hasExtension('.css'))
  if (scripts.length !== 1 || scripts.length + styles.length !== urls.length) {
    throw new Error('Sandbox requires a single UMD .js file and optional CSS')
  }

  Promise.all(styles.map((url) => lazyloadStyle(url))).catch(warn)
  return fetch(scripts[0])
    .then((response) => {
      if (!response.ok) {
        throw new Error(`Sandbox script request failed: ${response.status}`)
      }
      return response.text()
    })
    .then((source) => runUMD(source, name))
}

const runUMD = (source, name) => {
  // Keep writes local, including writes to read-only host properties.
  const local = Object.create(null)
  const scope = new Proxy(local, {
    get(target, key) {
      if (key === name || key in target) return target[key]
      return window[key]
    }
  })
  local.window = local.self = local.globalThis = scope

  // Select the browser branch of UMD. CSP or evaluation failures propagate.
  try {
    const run = new Function(
      'window', 'self', 'globalThis', 'module', 'exports', 'define', source
    )
    run.call(scope, scope, scope, scope)
  } catch (error) {
    throw new Error(`Sandbox UMD execution failed for '${name}': ${error}`)
  }

  const entry = Object.prototype.hasOwnProperty.call(local, name) && local[name]
  if (entry === scope || (!isObject(entry) && !isFunction(entry))) {
    throw new Error(`Missing or invalid sandbox UMD entry '${name}'`)
  }
  return entry
}

/**
 * install
 * @description install .js or .css files
 * @typedef {string} Link
 * @param {Array<Link>} urls
 * @param {string} name
 *
 * @returns {Promise<import('..').SubAppConfig|undefined>}
 */
const install = (urls, name) => {
  const css = urls.filter((url) => url.endsWith('.css'))
  const scripts = urls.filter((url) => url.endsWith('.js'))

  if (isArray(css) && css.length) {
    Promise.all(css.map((css) => lazyloadStyle(css))).catch(warn)
  }

  if (isArray(scripts) && scripts.length) {
    return serialExecute(
      // @ts-ignore
      scripts.map((script) => () => retry(() => lazyLoadScript(script, name)))
    ) /* .catch((error) => {
      warn(error)
    }) */
  } else {
    return warn(`No any valid script be found in ${urls}`)
  }
}

/**
 * @description execute an array of promises serially
 * @template T
 * @param {Array<Promise<T>>} promises
 * @returns {Promise<T>} the finally result of promises
 */
const serialExecute = (promises) => {
  return promises.reduce((chain, next) => {
    return (
      chain
        // @ts-ignore
        .then((retVal) => next(retVal))
        .catch((err) => {
          throw err
        })
    )
  }, Promise.resolve())
}
