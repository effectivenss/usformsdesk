/* US Forms Desk — site search (static search-index.json + plain JS, no dependencies) */
(function () {
  "use strict";

  var root = document.querySelector("[data-site-search]");
  if (!root) return;

  var form = root.querySelector("[data-search-form]");
  var input = root.querySelector("[data-search-input]");
  var clearBtn = root.querySelector("[data-search-clear]");
  var panel = root.querySelector("[data-search-panel]");
  var resultsBlock = root.querySelector("[data-ss-results-block]");
  var resultsList = root.querySelector("[data-ss-results]");
  var statusEl = root.querySelector("[data-ss-status]");
  var suggestBlock = root.querySelector("[data-ss-suggest-block]");
  var suggestTitle = root.querySelector("[data-ss-suggest-title]");
  var suggestWrap = root.querySelector("[data-ss-suggest]");

  /* Popular searches shown in the empty field (each one returns results in search-index.json) */
  var RECOMMENDED = ["1099", "W-9", "LLC", "Payroll", "EIN", "Tax Software", "Lease", "W-2"];
  /* Fallback suggestions shown when a query returns nothing */
  var FALLBACK = ["1099", "W-9", "LLC", "Payroll", "Tax Software"];

  var TYPE_LABELS = {
    calculator: "Calculator",
    form: "State form",
    print: "Printable form",
    guide: "Guide",
    saas: "Software comparison",
    hub: "Desk hub"
  };
  var MAX_TERM_LEN = 24;

  var items = [];
  var ready = false;
  var loadError = false;
  var pendingQuery = "";
  var state = "closed"; /* idle | results | empty | closed */

  function norm(s) {
    return String(s == null ? "" : s).toLowerCase().replace(/\s+/g, " ").trim();
  }
  function compact(s) {
    return norm(s).replace(/[^a-z0-9]+/g, " ");
  }

  function prepare(list) {
    return (list || []).map(function (it) {
      var copy = {};
      for (var k in it) {
        if (Object.prototype.hasOwnProperty.call(it, k)) copy[k] = it[k];
      }
      copy._title = norm(it.title);
      copy._summary = norm(it.summary);
      copy._tags = norm((it.tags || []).join(" "));
      copy._keywords = norm((it.keywords || []).join(" "));
      copy._category = norm([it.category || "", it.category_slug || "", it.type_label || ""].join(" "));
      copy._type = norm([it.type || "", TYPE_LABELS[it.type] || ""].join(" "));
      copy._hay = norm([
        it.title,
        it.summary,
        it.category,
        it.category_slug,
        it.type_label,
        TYPE_LABELS[it.type] || "",
        (it.tags || []).join(" "),
        (it.keywords || []).join(" "),
        it.url
      ].join(" "));
      copy._compact = compact(copy._hay);
      return copy;
    });
  }

  function tokenMatches(it, t) {
    if (it._hay.indexOf(t) !== -1) return true;
    var tc = t.replace(/[^a-z0-9]+/g, " ").trim();
    if (tc.length >= 2 && /^[a-z0-9 ]+$/.test(tc) && it._compact.indexOf(tc) !== -1) return true;
    return false;
  }

  function search(q) {
    var nq = norm(q);
    if (!nq) return [];
    var tokens = nq.split(" ").filter(function (t) { return t.length > 0; });
    var scored = [];
    items.forEach(function (it) {
      for (var i = 0; i < tokens.length; i++) {
        if (!tokenMatches(it, tokens[i])) return;
      }
      var score = 0;
      tokens.forEach(function (t) {
        var tc = t.replace(/[^a-z0-9]+/g, " ").trim();
        if (it._title.indexOf(t) !== -1) score += 6;
        if (it._keywords.indexOf(t) !== -1) score += 4;
        else if (tc.length >= 3 && it._keywords.indexOf(tc) !== -1) score += 4;
        if (it._tags.indexOf(t) !== -1) score += 3;
        if (it._category.indexOf(t) !== -1) score += 2;
        if (it._type.indexOf(t) !== -1) score += 1;
        if (it._summary.indexOf(t) !== -1) score += 1;
      });
      if (it.type === "hub") score -= 2;
      scored.push({ item: it, score: score });
    });
    scored.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return String(b.item.title || "").localeCompare(String(a.item.title || ""));
    });
    return scored.map(function (x) { return x.item; });
  }

  function validTerm(term, q) {
    var t = String(term == null ? "" : term).trim();
    if (!t || t.length > MAX_TERM_LEN) return false;
    if (t.split(/\s+/).length > 3) return false;
    if (/[<>]/.test(t)) return false;
    if (q != null && norm(t) === norm(q)) return false;
    return search(t).length > 0;
  }

  /* When there are results: related searches from shared tags, categories and keywords (3-6 chips) */
  function relatedFor(q, results) {
    var scores = {};
    var labels = {};
    function add(term, w) {
      var t = String(term == null ? "" : term).trim();
      if (!t || t.length > MAX_TERM_LEN) return;
      var key = norm(t);
      if (!labels[key]) labels[key] = t;
      scores[key] = (scores[key] || 0) + w;
    }
    var basis = results.filter(function (it) { return it.type !== "hub"; });
    if (!basis.length) basis = results;
    basis.slice(0, 5).forEach(function (it, idx) {
      var w = 5 - idx;
      (it.tags || []).forEach(function (t) { add(t, w * 3); });
      if (it.category) add(it.category, w * 2);
      (it.keywords || []).forEach(function (k) { add(k, w); });
    });
    var picked = [];
    Object.keys(scores).sort(function (a, b) {
      return scores[b] - scores[a] || a.length - b.length;
    }).forEach(function (key) {
      if (picked.length >= 6) return;
      var term = labels[key];
      if (term === undefined) return;
      if (picked.indexOf(term) !== -1) return;
      if (!validTerm(term, q)) return;
      picked.push(term);
    });
    for (var i = 0; i < RECOMMENDED.length && picked.length < 3; i++) {
      var r = RECOMMENDED[i];
      if (!validTerm(r, q)) continue;
      if (picked.indexOf(r) !== -1) continue;
      picked.push(r);
    }
    return picked.slice(0, 6);
  }

  function makeChip(term) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "ss-chip";
    b.setAttribute("data-ss-chip", term);
    b.textContent = term;
    b.addEventListener("click", function () {
      input.value = term;
      clearBtn.hidden = false;
      execute(term, true);
      input.focus();
    });
    return b;
  }

  function renderChips(terms) {
    suggestWrap.textContent = "";
    terms.forEach(function (t) { suggestWrap.appendChild(makeChip(t)); });
  }

  function renderResults(list) {
    resultsList.textContent = "";
    list.forEach(function (it) {
      var li = document.createElement("li");
      li.className = "ss-result";
      var a = document.createElement("a");
      a.className = "ss-result-link";
      a.href = it.url; /* root-absolute path · same-tab navigation (no target) */
      var meta = document.createElement("span");
      meta.className = "ss-result-meta";
      var typeLabel = it.type_label || TYPE_LABELS[it.type] || "Page";
      var metaText = it.type === "hub"
        ? typeLabel + (it.category ? " · " + it.category : "")
        : [it.category || "", typeLabel].filter(Boolean).join(" · ");
      meta.textContent = metaText;
      var title = document.createElement("strong");
      title.className = "ss-result-title";
      title.textContent = it.title;
      a.appendChild(meta);
      a.appendChild(title);
      if (it.summary) {
        var sum = document.createElement("span");
        sum.className = "ss-result-summary";
        sum.textContent = it.summary;
        a.appendChild(sum);
      }
      li.appendChild(a);
      resultsList.appendChild(li);
    });
  }

  function setState(next) {
    state = next;
    root.setAttribute("data-search-state", next);
    panel.setAttribute("data-search-state", next);
    panel.hidden = next === "closed";
    input.setAttribute("aria-expanded", next === "results" || next === "empty" ? "true" : "false");
  }

  function renderIdle() {
    resultsBlock.hidden = true;
    resultsList.textContent = "";
    statusEl.textContent = "";
    suggestBlock.hidden = false;
    suggestTitle.textContent = "Popular searches";
    suggestWrap.setAttribute("aria-label", "Popular searches");
    var recs = RECOMMENDED.filter(function (t) { return !ready || validTerm(t, null); });
    renderChips(recs);
    setState("idle");
  }

  function renderEmpty(q) {
    resultsBlock.hidden = false;
    resultsList.textContent = "";
    statusEl.textContent = "No results for \u201C" + q + "\u201D. Try one of these popular searches:";
    suggestBlock.hidden = false;
    suggestTitle.textContent = "Popular searches";
    suggestWrap.setAttribute("aria-label", "Try one of these popular searches");
    renderChips(FALLBACK.filter(function (t) { return validTerm(t, null); }));
    setState("empty");
  }

  function renderFound(q, list) {
    resultsBlock.hidden = false;
    statusEl.textContent = "\u201C" + q + "\u201D \u2014 " + list.length + (list.length === 1 ? " result" : " results");
    renderResults(list);
    suggestBlock.hidden = false;
    suggestTitle.textContent = "Related searches";
    suggestWrap.setAttribute("aria-label", "Related searches");
    renderChips(relatedFor(q, list));
    setState("results");
  }

  function syncUrl(q) {
    try {
      var url = new URL(window.location.href);
      if (q) url.searchParams.set("q", q);
      else url.searchParams.delete("q");
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    } catch (err) { /* ignore */ }
  }

  function execute(q, updateUrl) {
    var query = String(q == null ? "" : q).trim();
    if (updateUrl) syncUrl(query);
    if (!query) { renderIdle(); return; }
    if (!ready) {
      pendingQuery = query;
      if (loadError) {
        resultsBlock.hidden = false;
        resultsList.textContent = "";
        statusEl.textContent = "The search index could not be loaded. Please try again in a moment.";
        suggestBlock.hidden = true;
        setState("empty");
      }
      return;
    }
    pendingQuery = "";
    var list = search(query);
    if (!list.length) renderEmpty(query);
    else renderFound(query, list);
  }

  input.addEventListener("input", function () {
    clearBtn.hidden = input.value.length === 0;
    var v = input.value.trim();
    if (!v) { syncUrl(""); renderIdle(); return; }
    execute(v, true);
  });

  clearBtn.addEventListener("click", function () {
    input.value = "";
    clearBtn.hidden = true;
    syncUrl("");
    renderIdle();
    input.focus();
  });

  input.addEventListener("keydown", function (e) {
    if (e.key === "Escape" || e.key === "Esc") {
      e.preventDefault();
      input.value = "";
      clearBtn.hidden = true;
      syncUrl("");
      renderIdle();
      setState("closed");
      input.blur();
    }
  });

  input.addEventListener("focus", function () {
    if (state === "closed") renderIdle();
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var v = input.value.trim();
    if (!v) { renderIdle(); input.focus(); return; }
    execute(v, true);
  });

  var rootPath = root.getAttribute("data-search-root") || "/";
  var indexUrl = rootPath + "search-index.json";

  try {
    if (window.matchMedia && window.matchMedia("(max-width: 480px)").matches) {
      input.placeholder = "Search 1099, W-9, LLC";
    }
  } catch (err) { /* ignore */ }

  fetch(indexUrl, { cache: "no-cache" })
    .then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    })
    .then(function (data) {
      items = prepare(Array.isArray(data) ? data : (data && data.items) || []);
      ready = true;
      root.setAttribute("data-search-ready", "true");
      var qp = "";
      try { qp = new URLSearchParams(window.location.search).get("q") || ""; } catch (err) { qp = ""; }
      var initial = qp.trim();
      if (initial) {
        input.value = initial;
        clearBtn.hidden = false;
        execute(initial, false);
      } else if (pendingQuery) {
        input.value = pendingQuery;
        clearBtn.hidden = false;
        execute(pendingQuery, true);
      } else {
        renderIdle();
      }
    })
    .catch(function () {
      loadError = true;
      root.setAttribute("data-search-ready", "error");
      renderIdle();
      if (pendingQuery) execute(pendingQuery, false);
    });
})();
