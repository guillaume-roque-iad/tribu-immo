const presentationPage = /^(?:\/(?:en|es|it|de|pt))?\/presentation-opportunites-affaires(?:\.html|\/)?$/;
const simulatorPage = /^\/simulateur(?:-outil)?(?:\.html|\/)?$/;
const jsonLd = /(<script\b[^>]*type=["']application\/ld\+json["'][^>]*>)([\s\S]*?)(<\/script>)/gi;

function filterExpiredEvents(html, now) {
  return html.replace(jsonLd, (block, open, data, close) => {
    let schema;
    try {
      schema = JSON.parse(data);
    } catch {
      return block;
    }
    const graph = schema?.['@graph'];
    if (!Array.isArray(graph)) return block;
    const upcoming = graph.filter(node => node?.['@type'] !== 'Event' || Date.parse(node.endDate) > now);
    if (upcoming.length === graph.length) return block;
    if (!upcoming.length) return '';
    schema['@graph'] = upcoming;
    return open + JSON.stringify(schema).replaceAll('<', '\\u003c') + close;
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const isPresentation = presentationPage.test(url.pathname);
    const isSession = isPresentation && url.searchParams.has('session');
    const isProfile = simulatorPage.test(url.pathname) && url.searchParams.has('profil');
    const hasEventMarkup = isPresentation && (request.method === 'GET' || request.method === 'HEAD');
    const assetRequest = hasEventMarkup ? new Request(request) : request;
    if (hasEventMarkup) {
      // The response can change at the end of a session without an asset rebuild.
      assetRequest.headers.delete('If-None-Match');
      assetRequest.headers.delete('If-Modified-Since');
    }

    const response = await env.ASSETS.fetch(assetRequest);
    const isEventHtml = hasEventMarkup && response.status === 200 &&
      response.headers.get('Content-Type')?.includes('text/html');
    const markNoindex = (isSession || isProfile) && (response.status === 200 || response.status === 304);
    if (!isEventHtml && !markNoindex) return response;

    const headers = new Headers(response.headers);
    if (isEventHtml) {
      for (const header of ['Content-Length', 'Content-Encoding', 'ETag', 'Last-Modified']) headers.delete(header);
      headers.set('Cache-Control', 'no-cache');
    }
    if (markNoindex) {
      headers.set('X-Robots-Tag', 'noindex, follow');
      headers.set('Cache-Control', 'private, no-store');
    }

    const body = isEventHtml && request.method === 'GET'
      ? filterExpiredEvents(await response.text(), Date.now())
      : response.body;
    return new Response(body, { status: response.status, statusText: response.statusText, headers });
  },
};
