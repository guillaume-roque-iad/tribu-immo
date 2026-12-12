const presentationPage = /^(?:\/(?:en|es|it|de|pt))?\/presentation-opportunites-affaires(?:\.html|\/)?$/;
const simulatorPage = /^\/simulateur(?:-outil)?(?:\.html|\/)?$/;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const isSession = presentationPage.test(url.pathname) && url.searchParams.has('session');
    const isProfile = simulatorPage.test(url.pathname) && url.searchParams.has('profil');
    const response = await env.ASSETS.fetch(request);

    if ((!isSession && !isProfile) || (response.status !== 200 && response.status !== 304)) {
      return response;
    }

    const marked = new Response(response.body, response);
    marked.headers.set('X-Robots-Tag', 'noindex, follow');
    // Keep responses carrying this directive out of shared caches for the base URL.
    marked.headers.set('Cache-Control', 'private, no-store');
    return marked;
  },
};
