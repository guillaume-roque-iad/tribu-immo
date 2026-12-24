import {newsletter} from './newsletter.mjs';
const presentationPage = /^(?:\/(?:en|es|it|de|pt))?\/presentation-opportunites-affaires(?:\.html|\/)?$/;
const simulatorPage = /^\/simulateur(?:-outil)?(?:\.html|\/)?$/;
const jsonLd = /(<script\b[^>]*type=["']application\/ld\+json["'][^>]*>)([\s\S]*?)(<\/script>)/gi;

export function filterExpiredEvents(html, now) {
  const closed = new Set();
  html = html.replace(/<article\b[^>]*\bdata-poa-start="([^"]+)"[^>]*>[\s\S]*?<\/article>/gi, (card,start) => {
    if (!(Date.parse(start) <= now + 3600000)) return card;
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
    const upcoming = graph.filter(node => node?.['@type'] !== 'Event' || !(Date.parse(node.startDate) <= now + 3600000));
    if (!upcoming.length) return '';
    schema['@graph'] = upcoming;
    return open + JSON.stringify(schema).replaceAll('<', '\\u003c') + close;
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if(url.pathname==='/newsletter')return newsletter(request);
    // Only canonicalize roots of supported languages and real HTML routes.
    if (request.method === 'GET' || request.method === 'HEAD') {
      if (/^\/(en|es|de|it|pt)$/.test(url.pathname)) {
        url.pathname += '/';
        return Response.redirect(url.href, 301);
      }
    }
    // Calendar attachments can be downloaded but should not appear as search hits.
    if (url.pathname === '/assets/checklist-changement-reseau.csv' || /^\/agenda\/[^/]+\/[^/]+\.ics$/i.test(url.pathname)) {
      const file = await env.ASSETS.fetch(request);
      const calendar = new Response(file.body, file);
      calendar.headers.set('X-Robots-Tag','noindex');
      return calendar;
    }
    const isPresentation = presentationPage.test(url.pathname);
    // Legacy booking links resolve to the canonical document, preserving campaigns.
    const session = url.searchParams.get('session');
    if (isPresentation && /^\d{4}-\d{2}-\d{2}$/.test(session) && /^(GET|HEAD)$/.test(request.method)) {
      url.pathname=url.pathname.replace(/(?:\.html|\/)$/, '');
      url.searchParams.delete('session');
      url.hash='session-'+session;
      return Response.redirect(url.href, 301);
    }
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
    const markNoindex = isProfile && (response.status === 200 || response.status === 304);
    if (!isDynamicHtml && !markNoindex) return response;

    const headers = new Headers(response.headers);
    // Keep the home policy restrictive. Only the three event handlers pinned in seo-lot2 are allowed.
    if (isDynamicHtml && hasEventMarkup && !isPresentation) {
      headers.set('Content-Security-Policy', "frame-ancestors 'self'; base-uri 'self'; object-src 'none'; script-src 'self' https://static.cloudflareinsights.com https://www.googletagmanager.com; script-src-attr 'unsafe-hashes' 'sha256-p5PnWJvMOnsZyLjxblLBMDwBfOASHA7CQcLYb5mwepY=' 'sha256-vAYQG5ZCmEs4y1YCvRn4+aJJIWpwHkIkCxh6T7UClMM=' 'sha256-7HlDDE431LZ8wq3En3eATYvGNad/GXnbkqX5U9toEVw='");
    }
    // Profile selection happens in the browser. The public HTML contains no user input.
    headers.set('Cache-Control', 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400');
    if (isDynamicHtml) {
      for (const header of ['Content-Length', 'Content-Encoding', 'ETag', 'Last-Modified']) headers.delete(header);
    }
    if (markNoindex) {
      headers.set('X-Robots-Tag', 'noindex, follow');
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
