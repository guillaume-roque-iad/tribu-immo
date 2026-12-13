const presentationPage = /^(?:\/(?:en|es|it|de|pt))?\/presentation-opportunites-affaires(?:\.html|\/)?$/;
const simulatorPage = /^\/simulateur(?:-outil)?(?:\.html|\/)?$/;
const jsonLd = /(<script\b[^>]*type=["']application\/ld\+json["'][^>]*>)([\s\S]*?)(<\/script>)/gi;

export function filterExpiredEvents(html, now) {
  const closed = new Set();
  html = html.replace(/<article\b[^>]*\bdata-poa-start="([^"]+)"[^>]*>[\s\S]*?<\/article>/gi, (card,start) => {
    if (!(Date.parse(start) <= now)) return card;
    closed.add(start.slice(0,10));
    return '';
  });
  html = html.replace(/<option\b[^>]*\bvalue="(\d{4}-\d{2}-\d{2})"[^>]*>[\s\S]*?<\/option>/gi,
    (option,day) => closed.has(day) ? '' : option);
  return html.replace(jsonLd, (block, open, data, close) => {
    let schema;
    try {
      schema = JSON.parse(data);
    } catch {
      return block;
    }
    const graph = schema?.['@graph'];
    if (!Array.isArray(graph)) return block;
    const upcoming = graph.filter(node => node?.['@type'] !== 'Event' || !(Date.parse(node.endDate) <= now));
    for (const event of upcoming) {
      if (event?.['@type']==='Event' && event.offers && Date.parse(event.startDate)<=now) delete event.offers;
    }
    if (!upcoming.length) return '';
    schema['@graph'] = upcoming;
    return open + JSON.stringify(schema).replaceAll('<', '\\u003c') + close;
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    // Only canonicalize roots of supported languages and real HTML routes.
    if (request.method === 'GET' || request.method === 'HEAD') {
      if (/^\/(en|es|de|it|pt)$/.test(url.pathname)) {
        url.pathname += '/';
        return Response.redirect(url.href, 301);
      }
    }
    // Calendar attachments can be downloaded but should not appear as search hits.
    if (/^\/agenda\/[^/]+\/[^/]+\.ics$/i.test(url.pathname)) {
      const file = await env.ASSETS.fetch(request);
      const calendar = new Response(file.body, file);
      calendar.headers.set('X-Robots-Tag','noindex');
      return calendar;
    }
    const isPresentation = presentationPage.test(url.pathname);
    const isSession = isPresentation && url.searchParams.has('session');
    const isProfile = simulatorPage.test(url.pathname) && url.searchParams.has('profil');
    const hasEventMarkup = (isPresentation || /^\/(?:en\/|es\/|de\/|it\/|pt\/)?$/.test(url.pathname)) && (request.method === 'GET' || request.method === 'HEAD');
    const transform = hasEventMarkup || isProfile;
    const assetRequest = transform ? new Request(request) : request;
    if (transform) {
      // The response can change at the end of a session without an asset rebuild.
      assetRequest.headers.delete('If-None-Match');
      assetRequest.headers.delete('If-Modified-Since');
    }

    const response = await env.ASSETS.fetch(assetRequest);
    const isDynamicHtml = transform && response.status === 200 &&
      response.headers.get('Content-Type')?.includes('text/html');
    const markNoindex = (isSession || isProfile) && (response.status === 200 || response.status === 304);
    if (!isDynamicHtml && !markNoindex) return response;

    const headers = new Headers(response.headers);
    if (isDynamicHtml) {
      for (const header of ['Content-Length', 'Content-Encoding', 'ETag', 'Last-Modified']) headers.delete(header);
      headers.set('Cache-Control', isPresentation ? 'no-store' : 'public, max-age=0, must-revalidate');
    }
    if (markNoindex) {
      headers.set('X-Robots-Tag', 'noindex, follow');
      headers.set('Cache-Control', 'private, no-store');
    }

    let body = response.body;
    if (isDynamicHtml && request.method === 'GET') {
      body = await response.text();
      if (hasEventMarkup) body = filterExpiredEvents(body, Date.now());
      if (markNoindex) body = body.replace(/<meta name="robots" content="[^"]*">/i, '<meta name="robots" content="noindex, follow">')
        .replace(/<link rel="alternate" hreflang="[^"]+" href="[^"]*">/gi, '');
    }
    return new Response(body, { status: response.status, statusText: response.statusText, headers });
  },
};
