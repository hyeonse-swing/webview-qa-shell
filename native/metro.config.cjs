const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const previousMiddleware = config.server.enhanceMiddleware;
const launchTarget = process.env.WEBVIEW_QA_LAUNCH_TARGET;
const loopback = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

config.server.enhanceMiddleware = (middleware, server) => {
  const next = previousMiddleware ? previousMiddleware(middleware, server) : middleware;
  return (request, response, done) => {
    if (request.url !== '/_webview-qa/launch-target') return next(request, response, done);

    const host = request.headers.host ?? '';
    if (!launchTarget || request.method !== 'GET' ||
        !loopback.has(request.socket.remoteAddress) ||
        !/^(?:localhost|127\.0\.0\.1|10\.0\.2\.2|\[::1\])(?::\d+)?$/.test(host) ||
        request.headers['x-webview-qa-launch'] !== '1' || request.headers.origin) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, {
      'Cache-Control': 'no-store',
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
    }).end(JSON.stringify(launchTarget));
  };
};

module.exports = config;
