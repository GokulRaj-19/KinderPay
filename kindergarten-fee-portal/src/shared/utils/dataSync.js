const EVENT_NAME = 'kinderpay:data-changed'
const CHANNEL_NAME = 'kinderpay_data_sync'

let channel = null
function getChannel() {
  if (typeof BroadcastChannel === 'undefined') return null
  if (!channel) {
    channel = new BroadcastChannel(CHANNEL_NAME)
  }
  return channel
}

/**
 * Notify listeners (including the Dashboard in this or other tabs) that backend data changed.
 */
export function emitDataChanged(detail = {}) {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail }))
  try {
    getChannel()?.postMessage({ ...detail, ts: Date.now() })
  } catch {
    // ignore BroadcastChannel errors
  }
}

/**
 * Subscribe to data-change events across the app and across browser tabs.
 * Returns an unsubscribe cleanup function.
 */
export function onDataChanged(handler) {
  if (typeof window === 'undefined') return () => {}
  const onWindowEvent = (e) => handler(e.detail)
  window.addEventListener(EVENT_NAME, onWindowEvent)

  const ch = getChannel()
  const onChannelMsg = (e) => handler(e.data)
  ch?.addEventListener('message', onChannelMsg)

  return () => {
    window.removeEventListener(EVENT_NAME, onWindowEvent)
    ch?.removeEventListener('message', onChannelMsg)
  }
}
