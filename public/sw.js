// Never cache account pages, tokens, tickets or API responses.
self.addEventListener("fetch", (event) => {
  if (event.request.mode === "navigate")
    event.respondWith(
      fetch(event.request).catch(
        () =>
          new Response(
            '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline · DoubleG Studio</title><main style="font:18px system-ui;max-width:32em;padding:10vw;margin:auto"><h1>DoubleG Studio</h1><p>You’re offline. Reconnect to sync with the crew.</p><a href="/">Return to the lobby</a></main>',
            {
              headers: {
                "Content-Type": "text/html;charset=utf-8",
                "Cache-Control": "no-store",
              },
            },
          ),
      ),
    );
});
