import { useEffect, useRef, useState, useCallback } from 'react'

const WS_STATES = { 0: 'connecting', 1: 'connected', 2: 'closing', 3: 'disconnected' }

export function useWebSocket(url, onMessage) {
  const ws          = useRef(null)
  const retryTimer  = useRef(null)
  const retryCount  = useRef(0)
  const onMsgRef    = useRef(onMessage)
  const [status, setStatus] = useState('disconnected')

  // Keep callback ref fresh without re-triggering connect effect
  useEffect(() => { onMsgRef.current = onMessage }, [onMessage])

  const connect = useCallback(() => {
    if (ws.current?.readyState === WebSocket.OPEN) return

    const token = localStorage.getItem('access_token')
    if (!token) return

    const fullUrl = `${url}?token=${token}`
    ws.current = new WebSocket(fullUrl)
    setStatus('connecting')

    ws.current.onopen = () => {
      setStatus('connected')
      retryCount.current = 0
      clearTimeout(retryTimer.current)
    }

    ws.current.onmessage = (e) => {
      try { onMsgRef.current?.(JSON.parse(e.data)) } catch { /* skip */ }
    }

    ws.current.onerror = () => setStatus('error')

    ws.current.onclose = () => {
      setStatus('disconnected')
      // Exponential back-off: 2s, 4s, 8s, max 30s
      const delay = Math.min(2000 * 2 ** retryCount.current, 30000)
      retryCount.current += 1
      retryTimer.current = setTimeout(connect, delay)
    }
  }, [url])

  useEffect(() => {
    connect()
    return () => {
      clearTimeout(retryTimer.current)
      ws.current?.close()
    }
  }, [connect])

  const send = useCallback((data) => {
    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify(data))
    }
  }, [])

  // Keep-alive ping every 25s
  useEffect(() => {
    const t = setInterval(() => send({ type: 'ping' }), 25000)
    return () => clearInterval(t)
  }, [send])

  return { status, send, reconnect: connect }
}
