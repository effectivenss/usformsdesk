/* US Forms Desk — 2027 Compliance Kit waitlist CTA + affiliate CTA slot hook.
 *
 * Two jobs, both opt-in and honest:
 *
 * 1) [data-kit-cta] — the "$14 Compliance Kit" early-access waitlist block on
 *    the three monetization-priority guides. The button ("Join the waitlist —
 *    $14") opens an inline interest-confirmation panel. Nothing is sent to a
 *    server and no email or payment is collected: the confirmation only logs an
 *    anonymous GA4 event (kit_waitlist_submit) and shows an honest message.
 *    GA4 events (sent only when typeof window.gtag === 'function'):
 *      - kit_cta_view       when the block is 50% visible; once per session
 *                           (sessionStorage, wrapped in try/catch).
 *                           params: guide_slug, cta_location
 *      - kit_cta_click      when "Join the waitlist — $14" is clicked.
 *                           params: guide_slug, cta_price (14)
 *      - kit_waitlist_submit  when "Notify me at launch" is confirmed.
 *                           params: guide_slug, cta_price (14),
 *                                   method: 'interest_confirm'
 *
 * 2) [data-affiliate-slot] — a single-partner CTA slot that stays hidden while
 *    assets/affiliate-config.js has `enabled: false` (or the partner's `url` is
 *    empty / not https://). Once the config is switched on with an approved
 *    tracking URL, this script fills the static button (href, target, rel
 *    "sponsored nofollow noopener"), reveals the adjacent FTC disclosure and
 *    logs:
 *      - affiliate_cta_view   once when the slot becomes 50% visible
 *                             params: partner, guide_slug, slot_id
 *      - affiliate_cta_click  on the partner button click
 *                             params: partner, guide_slug, slot_id
 *
 * Load order: assets/affiliate-config.js must come before this file.
 */
(function (global, doc) {
  "use strict";

  var VIEW_SESSION_KEY = "usfd_kit_cta_view";

  function gtagSend(name, params) {
    if (typeof global.gtag !== "function") return;
    try {
      global.gtag("event", name, params || {});
    } catch (e) {}
  }

  function sessionGet(key) {
    try {
      return global.sessionStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }

  function sessionSet(key, value) {
    try {
      global.sessionStorage.setItem(key, value);
    } catch (e) {}
  }

  function each(list, fn) {
    Array.prototype.forEach.call(list, fn);
  }

  function qsa(selector, root) {
    return (root || doc).querySelectorAll(selector);
  }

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

  /* ---------------------------------------------------------------- */
  /* 1) $14 Compliance Kit waitlist                                    */
  /* ---------------------------------------------------------------- */
  function initKitCtas() {
    var roots = qsa("[data-kit-cta]");
    if (!roots.length) return;

    each(roots, function (root) {
      var slug = root.getAttribute("data-guide-slug") || "";
      var location = root.getAttribute("data-cta-location") || "guide_inline";
      var openBtn = root.querySelector("[data-kit-open]");
      var panel = root.querySelector("[data-kit-panel]");
      var confirmBtn = root.querySelector("[data-kit-confirm]");
      var cancelBtn = root.querySelector("[data-kit-cancel]");
      var msg = root.querySelector("[data-kit-msg]");
      var viewed = false;
      var submitted = false;

      function sendView() {
        if (viewed) return;
        viewed = true;
        if (sessionGet(VIEW_SESSION_KEY)) return;
        sessionSet(VIEW_SESSION_KEY, "1");
        gtagSend("kit_cta_view", { guide_slug: slug, cta_location: location });
      }

      if ("IntersectionObserver" in global) {
        var io = new global.IntersectionObserver(function (entries) {
          for (var i = 0; i < entries.length; i++) {
            if (entries[i].isIntersecting) {
              sendView();
              io.disconnect();
              break;
            }
          }
        }, { threshold: 0.5 });
        io.observe(root);
      } else {
        sendView();
      }

      if (openBtn && panel) {
        openBtn.addEventListener("click", function () {
          gtagSend("kit_cta_click", { guide_slug: slug, cta_price: 14 });
          panel.hidden = false;
          openBtn.setAttribute("aria-expanded", "true");
          if (confirmBtn && !confirmBtn.disabled) {
            try { confirmBtn.focus(); } catch (e) {}
          }
        });
      }

      if (confirmBtn) {
        confirmBtn.addEventListener("click", function () {
          if (submitted) return;
          submitted = true;
          gtagSend("kit_waitlist_submit", {
            guide_slug: slug,
            cta_price: 14,
            method: "interest_confirm"
          });
          confirmBtn.disabled = true;
          if (msg) {
            msg.hidden = false;
            try { msg.scrollIntoView({ block: "nearest" }); } catch (e) {}
          }
          if (cancelBtn) cancelBtn.hidden = true;
        });
      }

      if (cancelBtn && panel) {
        cancelBtn.addEventListener("click", function () {
          panel.hidden = true;
          if (openBtn) {
            openBtn.setAttribute("aria-expanded", "false");
            try { openBtn.focus(); } catch (e) {}
          }
        });
      }
    });
  }

  /* ---------------------------------------------------------------- */
  /* 2) Affiliate CTA slots (Awin / partner network)                   */
  /* ---------------------------------------------------------------- */
  var SLOT_ALIASES = {
    "northwest-ra": { category: "llc", key: "northwest_registered_agent" },
    "zenbusiness-llc": { category: "llc", key: "zenbusiness" },
    "bizee-llc": { category: "llc", key: "bizee" }
  };

  function describeSlot(slot, key, category, fallbackNetwork) {
    return {
      key: key,
      category: category,
      url: slot.url.trim(),
      label: slot.label || key,
      network: slot.network || fallbackNetwork || ""
    };
  }

  function resolveAffiliateSlot(cfg, el) {
    if (!cfg || typeof cfg !== "object") return null;
    var slotId = el.getAttribute("data-affiliate-slot") || "";
    var alias = SLOT_ALIASES[slotId] || null;
    var category = (alias && alias.category) || el.getAttribute("data-aff-category") || "";
    if (!category) return null;
    var group = cfg[category];
    if (!group || typeof group !== "object" || !group.slots || typeof group.slots !== "object") return null;

    if (alias && alias.key) {
      var named = group.slots[alias.key];
      if (named && isHttpsUrl(named.url)) {
        return describeSlot(named, alias.key, category, group.network);
      }
      return null;
    }

    /* Generic placeholder slot (e.g. data-affiliate-slot="awin-placeholder"
     * with data-aff-category="tax_software"): use the first partner in the
     * category that has an approved https:// URL. */
    for (var key in group.slots) {
      if (!Object.prototype.hasOwnProperty.call(group.slots, key)) continue;
      var slot = group.slots[key];
      if (slot && isHttpsUrl(slot.url)) {
        return describeSlot(slot, key, category, group.network);
      }
    }
    return null;
  }

  function initAffiliateCtas() {
    var els = qsa("[data-affiliate-slot]");
    if (!els.length) return;
    var cfg = global.USFD_AFFILIATE_CONFIG;
    /* Disabled (or missing) config: leave every slot hidden — no dead link,
     * no placeholder box, no disclosure text on the page. */
    if (!cfg || cfg.enabled !== true) return;

    each(els, function (el) {
      var slot = resolveAffiliateSlot(cfg, el);
      if (!slot) return;
      var link = el.querySelector("[data-aff-link]");
      if (!link) return;

      var guideSlug = el.getAttribute("data-guide-slug") || "";
      var slotId = el.getAttribute("data-affiliate-slot") || slot.key;

      link.href = slot.url;
      link.target = "_blank";
      link.rel = "sponsored nofollow noopener";
      link.setAttribute("data-aff-slot", slot.key);
      link.setAttribute("data-partner", slot.key);
      link.textContent = "Visit " + slot.label + " →";
      link.hidden = false;

      var eyebrow = el.querySelector("[data-aff-label]");
      if (eyebrow && slot.network) eyebrow.textContent = "Partner offer · " + slot.network;

      var disclosure = el.querySelector("[data-aff-disclosure]");
      if (disclosure) disclosure.hidden = false;

      el.hidden = false;
      el.classList.add("is-active");

      var viewed = false;
      function sendView() {
        if (viewed) return;
        viewed = true;
        gtagSend("affiliate_cta_view", {
          partner: slot.key,
          guide_slug: guideSlug,
          slot_id: slotId
        });
      }

      if ("IntersectionObserver" in global) {
        var io = new global.IntersectionObserver(function (entries) {
          for (var i = 0; i < entries.length; i++) {
            if (entries[i].isIntersecting) {
              sendView();
              io.disconnect();
              break;
            }
          }
        }, { threshold: 0.5 });
        io.observe(el);
      } else {
        sendView();
      }

      link.addEventListener("click", function () {
        gtagSend("affiliate_cta_click", {
          partner: slot.key,
          guide_slug: guideSlug,
          slot_id: slotId
        });
      });
    });
  }

  function init() {
    initKitCtas();
    initAffiliateCtas();
  }

  if (doc.readyState === "loading") {
    doc.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(window, document);
