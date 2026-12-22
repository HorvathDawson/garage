// Inlined into index.html (see bootScript in vite.plugins.ts), so it runs
// before anything else loads and still works when the app's own files don't.
//
// Dropped connections: a file that fails to load is tried again after 1, 3
// and 8 seconds, and as soon as the connection is back. Pictures and styles
// are re-requested in place. A failed app script can't be, so the page
// reloads (at most three times in a row).
(function () {
  var WAITS = [1000, 3000, 8000];
  var tries = new WeakMap();

  function later(ms, run) {
    var done = false;
    var go = function () {
      if (done) return;
      done = true;
      removeEventListener('online', go);
      run();
    };
    setTimeout(go, ms);
    addEventListener('online', go);
  }

  // Replaces the browser's cached copy, in case what it kept is a bad answer.
  function refresh(url) {
    return fetch(url, { cache: 'reload' }).catch(function () {});
  }

  addEventListener('error', function (e) {
    var el = e.target;
    if (!el || !el.tagName) return;
    var n = tries.get(el) || 0;
    var isStyle = el.tagName === 'LINK' && el.rel === 'stylesheet';
    if (n >= WAITS.length || !(isStyle || el.tagName === 'IMG' || (el.tagName === 'SCRIPT' && el.type === 'module'))) return;
    tries.set(el, n + 1);

    if (el.tagName === 'IMG') {
      // The page only hears about the failure once the retries have run out.
      e.stopImmediatePropagation();
      later(WAITS[n], function () {
        if (!el.isConnected) return;
        if (el.srcset) el.srcset = el.srcset;
        else el.src = el.src;
      });
    } else if (isStyle) {
      later(WAITS[n], function () {
        refresh(el.href).then(function () {
          var copy = el.cloneNode();
          tries.set(copy, n + 1);
          el.replaceWith(copy);
        });
      });
    } else {
      var count = 0;
      try { count = +sessionStorage.getItem('boot-reloads') || 0; } catch (err) { return; }
      if (count >= WAITS.length) return;
      later(WAITS[count], function () {
        sessionStorage.setItem('boot-reloads', String(count + 1));
        refresh(el.src).then(function () { location.reload(); });
      });
    }
  }, true);

  addEventListener('load', function () {
    setTimeout(function () {
      var root = document.getElementById('root');
      try { if (root && root.dataset.ready) sessionStorage.removeItem('boot-reloads'); } catch (err) { /* storage blocked */ }
    }, 0);
  });
})();
