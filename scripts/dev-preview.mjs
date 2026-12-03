import http from 'node:http'
import { createKorinDeskHandler } from '../src/host.js'

const port = Number(process.env.PORT || 8788)
const runtime = createKorinDeskHandler()

const server = http.createServer(async (req, res) => {
  if (req.url === '/' || req.url === '') {
    res.statusCode = 302
    res.setHeader('Location', '/korin-desk/index.html')
    res.end()
    return
  }
  await runtime.handleRequest(req, res)
})

server.listen(port, '127.0.0.1', () => {
  console.log(`[dsh-korin-desk] preview running at http://127.0.0.1:${port}/korin-desk/index.html`)
  console.log(`[dsh-korin-desk] data dir: ${runtime.dataDir}`)
})

process.on('SIGINT', () => {
  runtime.close()
  server.close(() => process.exit(0))
})
