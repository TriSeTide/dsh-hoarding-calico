import { clientBundle } from './build/tsdown.client.ts'

// Host code runs from source. Reuse the vendored DSH client preset with source
// inputs, building only this plugin rather than emitting DSH types.
export default clientBundle(import.meta.dirname, [])({})
  .filter(config => config.name === '@trisetide/hoarding-calico/client')
