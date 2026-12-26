/* US Forms Desk — conditional affiliate slot renderer.
 *
 * Reads window.USFD_AFFILIATE_CONFIG (assets/affiliate-config.js) and fills each
 * `.aff-slot-wrap[data-aff-category]` container only when:
 *   - config.enabled === true, and
 *   - the slot's url is a valid https:// URL.
 * Otherwise the container stays hidden and empty, so no placeholder box or dead
 * link is ever shown.
 */
(function (global, doc) {
  var CATEGORY_META = {
    llc: {
      title: "LLC formation services for landlords and small businesses",
      note: "Services that help rental-property owners and small businesses set up an LLC. Affiliate links — we may earn a commission at no extra cost to you."
    },
    payroll_accounting: {
      title: "Payroll and accounting software",
      note: "Tools that handle payroll, invoicing, and bookkeeping for self-employed workers and small businesses. Affiliate links — we may earn a commission at no extra cost to you."
    },
    tax_software: {
      title: "Tax software for self-employed filers",
      note: "Software for filing self-employment and 1099 tax returns. Affiliate links — we may earn a commission at no extra cost to you."
    }
  };

  function isHttpsUrl(value) {
    if (typeof value !== "string") return false;
    var trimmed = value.trim();
    if (!trimmed) return false;
    try {
      var u = new URL(trimmed);
      return u.protocol === "https:" && !!u.hostname && u.hostname.indexOf(".") !== -1;
    } catch (e) {
      return false;
    }
  }

  function make(tag, className, text) {
    var node = doc.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function validSlots(cfg, category) {
    var group = cfg[category];
    if (!group || typeof group !== "object") return [];
    var slots = group.slots;
    if (!slots || typeof slots !== "object") return [];
    var list = [];
    for (var key in slots) {
      if (!Object.prototype.hasOwnProperty.call(slots, key)) continue;
      var slot = slots[key];
      if (slot && isHttpsUrl(slot.url)) {
        list.push({
          key: key,
          url: slot.url.trim(),
          label: slot.label || key,
          description: slot.description || ""
        });
      }
    }
    return list;
  }

  function buildCard(slot) {
    var a = doc.createElement("a");
    a.className = "aff-card";
    a.href = slot.url;
    a.target = "_blank";
    a.rel = "sponsored nofollow noopener";
    a.setAttribute("data-aff-slot", slot.key);
    a.appendChild(make("span", "aff-card-name", slot.label));
    if (slot.description) a.appendChild(make("span", "aff-card-desc", slot.description));
    a.appendChild(make("span", "aff-card-cta", "Visit site →"));
    return a;
  }

  function buildBlock(category, slots) {
    var meta = CATEGORY_META[category] || { title: "Recommended tools", note: "" };
    var block = make("section", "aff-block");
    block.setAttribute("data-aff-block", category);
    var head = make("div", "aff-block-head");
    head.appendChild(make("h2", null, meta.title));
    if (meta.note) head.appendChild(make("p", null, meta.note));
    block.appendChild(head);

    var grid = make("div", "aff-grid");
    for (var i = 0; i < slots.length; i++) grid.appendChild(buildCard(slots[i]));
    block.appendChild(grid);
    return block;
  }

  function render() {
    var cfg = global.USFD_AFFILIATE_CONFIG;
    if (!cfg || cfg.enabled !== true) return;
    var wraps = doc.querySelectorAll(".aff-slot-wrap[data-aff-category]");
    for (var i = 0; i < wraps.length; i++) {
      var wrap = wraps[i];
      var raw = wrap.getAttribute("data-aff-category") || "";
      var categories = raw.split(",");
      var rendered = 0;
      for (var c = 0; c < categories.length; c++) {
        var category = categories[c].replace(/^\s+|\s+$/g, "");
        if (!category) continue;
        var slots = validSlots(cfg, category);
        if (!slots.length) continue;
        wrap.appendChild(buildBlock(category, slots));
        rendered++;
      }
      if (rendered > 0) {
        wrap.removeAttribute("hidden");
        wrap.classList.add("is-active");
      }
    }
  }

  if (doc.readyState === "loading") {
    doc.addEventListener("DOMContentLoaded", render);
  } else {
    render();
  }
})(window, document);
