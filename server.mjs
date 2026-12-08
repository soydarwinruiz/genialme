import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const files = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']],
  ['/app.js', ['app.js', 'text/javascript; charset=utf-8']]
]);

const port = Number(process.env.PORT || 3000);
createServer(async (request, response) => {
  const file = files.get(request.url.split('?')[0]);
  if (!file) {
    response.writeHead(404).end('Página no encontrada');
    return;
  }
  try {
    const body = await readFile(new URL('./public/' + file[0], import.meta.url));
    response.writeHead(200, { 'Content-Type': file[1] }).end(body);
  } catch {
    response.writeHead(500).end('No se pudo cargar el editor');
  }
}).listen(port, '0.0.0.0', () => console.log('Genialme · puerto ' + port));
