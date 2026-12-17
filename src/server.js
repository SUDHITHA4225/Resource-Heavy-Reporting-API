import { createServer as createHttpServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { AccessDeniedError, createReportCatalog, metrics } from './reporting.js';

function sendJson(response, statusCode, body) {
  response.writeHead(statusCode, { 'content-type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(body));
}

export function createServer() {
  const reports = createReportCatalog();

  return createHttpServer((request, response) => {
    const url = new URL(request.url, 'http://localhost');

    if (request.method === 'GET' && url.pathname === '/health') {
      sendJson(response, 200, { status: 'ok' });
      return;
    }

    if (request.method === 'GET' && url.pathname === '/api/metrics') {
      sendJson(response, 200, { total_instantiations: metrics.totalInstantiations });
      return;
    }

    if (request.method === 'POST' && url.pathname === '/api/metrics/reset') {
      metrics.reset();
      sendJson(response, 200, { message: 'Metrics reset successfully' });
      return;
    }

    if (request.method === 'GET' && url.pathname === '/api/reports') {
      sendJson(response, 200, [...reports.values()].map((proxy) => proxy.getMetadata()));
      return;
    }

    const generateMatch = request.method === 'GET'
      ? url.pathname.match(/^\/api\/reports\/([^/]+)\/generate$/)
      : null;

    if (generateMatch) {
      let id;
      try {
        id = decodeURIComponent(generateMatch[1]);
      } catch {
        sendJson(response, 404, { error: 'Report not found' });
        return;
      }

      const proxy = reports.get(id);
      if (!proxy) {
        sendJson(response, 404, { error: 'Report not found' });
        return;
      }

      const role = url.searchParams.get('role');
      if (!role) {
        sendJson(response, 400, { error: 'role is required' });
        return;
      }

      try {
        sendJson(response, 200, { id, content: proxy.generate(role) });
      } catch (error) {
        if (error instanceof AccessDeniedError) {
          sendJson(response, 403, { error: 'Access Denied' });
          return;
        }

        sendJson(response, 500, { error: 'Internal Server Error' });
      }
      return;
    }

    sendJson(response, 404, { error: 'Not Found' });
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number.parseInt(process.env.PORT ?? '8080', 10);
  const server = createServer();
  server.listen(port, '0.0.0.0', () => {
    console.log(`Reporting API listening on port ${port}`);
  });
}