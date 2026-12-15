const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const files = ['index.html','login.html','register.html','app.js','auth.js','config.js','style.css'];
const types = {'.html':'text/html','.css':'text/css','.js':'text/javascript'};
http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  const file = url === '/' ? 'index.html' : url.slice(1);
  if (!files.includes(file)) return res.writeHead(404).end();
  res.setHeader('Content-Type', types[path.extname(file)] + '; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  fs.createReadStream(path.join(__dirname, file)).pipe(res);
}).listen(5173, '127.0.0.1', () => console.log('http://127.0.0.1:5173'));
