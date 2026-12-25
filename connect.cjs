const path = require('node:path')
const server = path.join(__dirname, 'server.cjs')
const root = process.argv[2] ? path.resolve(process.argv[2]) : __dirname
const config = { mcpServers: { buddyreview: { command: process.execPath, args: [server, root] } } }
console.log(JSON.stringify(config, null, 2))
