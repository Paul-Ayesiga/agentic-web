// The one piece of code in front of each static site: plain http is redirected to https, so the page that keeps the
// visitor's AI key always arrives untampered. Every other request is the static file, served as before.
export default {
  fetch(request, env) {
    const url = new URL(request.url);
    if (url.protocol === "http:" && url.hostname !== "localhost" && url.hostname !== "127.0.0.1") {
      url.protocol = "https:";
      return Response.redirect(url.href, 308);
    }
    return env.ASSETS.fetch(request);
  },
};
