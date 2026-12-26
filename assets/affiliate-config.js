/* US Forms Desk — central affiliate & advertising configuration.
 *
 * This is the single place to switch affiliate links and ads on or off.
 * While `enabled` is false (or a slot's `url` is empty or not https://),
 * assets/affiliate-widget.js renders nothing and leaves no empty box on the page.
 *
 * To activate a slot: paste the approved tracking URL into its `url` field and
 * set the top-level `enabled` to true. Never publish an unapproved or placeholder URL.
 */
(function (global) {
  var DEFAULTS = {
    enabled: false,
    llc: {
      network: "Awin",
      slots: {
        northwest_registered_agent: {
          url: "",
          label: "Northwest Registered Agent",
          category: "llc",
          network: "Awin",
          description: "Registered agent and LLC formation service known for privacy-focused filings and responsive support."
        },
        zenbusiness: {
          url: "",
          label: "ZenBusiness",
          category: "llc",
          network: "Awin",
          description: "Online LLC formation packages with registered agent service and annual-report filing tools."
        },
        bizee: {
          url: "",
          label: "Bizee",
          category: "llc",
          network: "Awin",
          description: "LLC formation and registered agent packages for new landlords and small businesses."
        }
      }
    },
    payroll_accounting: {
      network: "PartnerStack",
      slots: {
        gusto: {
          url: "",
          label: "Gusto",
          category: "payroll_accounting",
          network: "PartnerStack",
          description: "Payroll, benefits, and contractor payments for small businesses and property-management teams."
        },
        xero: {
          url: "",
          label: "Xero",
          category: "payroll_accounting",
          network: "PartnerStack",
          description: "Cloud accounting software for freelancers, landlords, and small businesses."
        },
        bill: {
          url: "",
          label: "BILL",
          category: "payroll_accounting",
          network: "PartnerStack",
          description: "Accounts payable, invoicing, and spend management for small businesses."
        }
      }
    },
    tax_software: {
      network: "CJ / Impact",
      slots: {
        quickbooks: {
          url: "",
          label: "QuickBooks",
          category: "tax_software",
          network: "CJ / Impact",
          description: "Accounting and tax-ready bookkeeping software for self-employed workers and small businesses."
        },
        turbotax: {
          url: "",
          label: "TurboTax",
          category: "tax_software",
          network: "CJ / Impact",
          description: "Self-employed and 1099 tax-filing software from Intuit."
        },
        efile: {
          url: "",
          label: "eFile",
          category: "tax_software",
          network: "CJ / Impact",
          description: "Online federal and state e-filing for self-employed tax returns."
        }
      }
    },
    adsense: {
      enabled: false,
      clientId: ""
    },
    amazon_associates: {
      enabled: false,
      tag: ""
    }
  };

  function isPlainObject(v) {
    return v !== null && typeof v === "object" && Object.prototype.toString.call(v) === "[object Object]";
  }

  function merge(base, over) {
    var out = {};
    var key;
    for (key in base) {
      if (Object.prototype.hasOwnProperty.call(base, key)) {
        out[key] = isPlainObject(base[key]) ? merge(base[key], {}) : base[key];
      }
    }
    if (!isPlainObject(over)) return out;
    for (key in over) {
      if (!Object.prototype.hasOwnProperty.call(over, key)) continue;
      if (isPlainObject(over[key]) && isPlainObject(out[key])) {
        out[key] = merge(out[key], over[key]);
      } else {
        out[key] = over[key];
      }
    }
    return out;
  }

  /* If a page or test harness pre-defines window.USFD_AFFILIATE_CONFIG
   * (for example Playwright addInitScript), it is merged over the defaults
   * instead of being replaced. */
  global.USFD_AFFILIATE_CONFIG = merge(DEFAULTS, global.USFD_AFFILIATE_CONFIG);
})(window);
