/**
 * Adapts an existing Node-style (req, res) API handler to a Netlify Functions v2
 * Web Request/Response handler.
 */
export function toNetlifyHandler(nodeHandler) {
  return async (request, context) => {
    const headers = {};
    request.headers.forEach((value, key) => {
      headers[key.toLowerCase()] = value;
    });

    const clientIp =
      context?.ip ||
      headers['x-nf-client-connection-ip'] ||
      headers['x-forwarded-for'] ||
      '';

    const method = (request.method || 'GET').toUpperCase();
    const bodyText =
      method === 'GET' || method === 'HEAD' ? '' : await request.text();

    const req = {
      method,
      url: request.url,
      headers,
      body: bodyText,
      socket: { remoteAddress: clientIp },
    };

    const resHeaders = new Headers();
    let statusCode = 200;
    let responseBody = '';
    let sent = false;

    const res = {
      get statusCode() {
        return statusCode;
      },
      set statusCode(code) {
        statusCode = code;
      },
      get headersSent() {
        return sent;
      },
      setHeader(name, value) {
        resHeaders.set(name, String(value));
      },
      status(code) {
        statusCode = code;
        return res;
      },
      json(obj) {
        if (!resHeaders.has('content-type')) {
          resHeaders.set('content-type', 'application/json; charset=utf-8');
        }
        responseBody = JSON.stringify(obj);
        sent = true;
        return res;
      },
      end(chunk) {
        if (chunk !== undefined) {
          responseBody = typeof chunk === 'string' ? chunk : String(chunk);
        }
        sent = true;
        return res;
      },
    };

    await nodeHandler(req, res);

    return new Response(responseBody, {
      status: statusCode,
      headers: resHeaders,
    });
  };
}
