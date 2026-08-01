const { app, net, session } = require('electron')

const testUrl = 'https://api.deepseek.com/models'

app.whenReady().then(async () => {
  try {
    const proxy = await session.defaultSession.resolveProxy(testUrl)
    const response = await net.fetch(testUrl, {
      method: 'GET',
      signal: AbortSignal.timeout(20_000)
    })
    console.log(JSON.stringify({ proxy, status: response.status }))
    const usesProxy = /\bPROXY\b/i.test(proxy)
    app.exit(response.status === 401 && usesProxy ? 0 : 2)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    const cause = error instanceof Error && error.cause instanceof Error ? error.cause.message : ''
    console.error(JSON.stringify({ message, cause }))
    app.exit(1)
  }
})
