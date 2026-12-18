/* Quote/sell forms: client-side validation + honeypot + static-host endpoint,
 * with a mailto/sms fallback if JS is off or the endpoint is unavailable.
 * The form endpoint is baked into the HTML action attribute at build time
 * from site.config.json (form_endpoint); no JS configuration needed. */
(function () {
  "use strict";

  var phone = "(740) 438-7111";          /* replaced at build time */
  var email = "matthewisham06@gmail.com";          /* replaced at build time */
  var PLACEHOLDER = /^\[PLACEHOLDER|{{/;

  var QUOTE_FIELDS = ["name", "phone", "email", "town", "service", "device", "handoff", "when", "message"];
  var SELL_FIELDS = ["name", "phone", "email", "town", "device_type", "device", "turns_on", "account_removed", "message"];

  function say(status, msg, ok) {
    status.textContent = msg;
    status.className = "form-status " + (ok ? "ok" : "err");
  }

  function summary(form, fields, firstLine) {
    var data = new FormData(form);
    var lines = [firstLine, ""];
    fields.forEach(function (k) {
      var v = (data.get(k) || "").toString().trim();
      if (v) { lines.push(k + ": " + v); }
    });
    return lines.join("\n");
  }

  function fallbackMailto(form, cfg, status) {
    var subject = encodeURIComponent(cfg.mailtoSubject);
    var body = encodeURIComponent(summary(form, cfg.fields, cfg.firstLine));
    window.location.href = "mailto:" + email + "?subject=" + subject + "&body=" + body;
    say(status, "The form handler is not set up on this preview. We have opened your email app with your message instead - or call/text " + phone + ". (If nothing opened, email " + email + ".)", true);
  }

  function endpointConfigured(form) {
    var action = form.getAttribute("action") || "";
    /* Empty or still a placeholder (draft build) -> use the fallback. */
    return action.indexOf("http") === 0 && !PLACEHOLDER.test(action);
  }

  /* Pre-fill from the price finder: contact.html?service=...&repair=... */
  function prefill() {
    var params;
    try { params = new URLSearchParams(window.location.search); } catch (e) { return; }
    var service = params.get("service");
    var repair = params.get("repair");
    var sel = document.getElementById("q-service");
    if (service && sel) {
      for (var i = 0; i < sel.options.length; i++) {
        if (sel.options[i].value === service) { sel.selectedIndex = i; break; }
      }
    }
    var msg = document.getElementById("q-message");
    if (repair && msg && !msg.value) { msg.value = "Repair: " + repair + "\n"; }
  }

  var KINDS = {
    quote: {
      required: ["q-name", "q-phone", "q-message"],
      requiredMsg: "Please fill in your name, phone number, and a short description of the problem.",
      successMsg: "Thank you! Your quote request was sent. We will reply to confirm your price in writing. You can also call or text " + phone + ".",
      mailtoSubject: "Booking request - Isham PC & Phone Repair",
      firstLine: "Quote request",
      fields: QUOTE_FIELDS
    },
    sell: {
      required: ["s-name", "s-phone", "s-device", "s-message"],
      requiredMsg: "Please fill in your name, phone number, the model and what's wrong with it.",
      successMsg: "Thanks! We got your device details and will text you an offer. You can also text photos to " + phone + ".",
      mailtoSubject: "Sell request - Isham PC & Phone Repair",
      firstLine: "Sell request",
      fields: SELL_FIELDS
    }
  };

  function wire(form) {
    var kind = form.getAttribute("data-kind") || "quote";
    var cfg = KINDS[kind] || KINDS.quote;
    var status = document.getElementById(form.id + "-status") || document.getElementById("form-status");
    if (!status) { return; }

    form.addEventListener("submit", function (ev) {
      /* Honeypot: if the hidden field is filled, pretend success, do nothing. */
      var hp = form.querySelector('input[name="website"]');
      if (hp && hp.value) { ev.preventDefault(); say(status, "Thank you! We will be in touch.", true); return; }

      /* Client-side validation */
      var bad = [];
      cfg.required.forEach(function (id) {
        var el = document.getElementById(id);
        if (!el) { return; }
        var ok = el.value.trim().length > 0;
        el.setAttribute("aria-invalid", ok ? "false" : "true");
        if (!ok) { bad.push(el); }
      });
      if (bad.length) {
        ev.preventDefault();
        say(status, cfg.requiredMsg, false);
        bad[0].focus();
        return;
      }

      if (!endpointConfigured(form)) {
        ev.preventDefault();
        fallbackMailto(form, cfg, status);
        return;
      }

      /* Endpoint configured: POST with fetch, fall back to mailto on failure. */
      ev.preventDefault();
      var data = {};
      new FormData(form).forEach(function (v, k) { data[k] = v; });

      fetch(form.getAttribute("action"), {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(data)
      }).then(function (res) {
        if (!res.ok) { throw new Error("HTTP " + res.status); }
        say(status, cfg.successMsg, true);
        form.reset();
      }).catch(function () {
        say(status, "The form could not be sent. Opening your email app instead - or call/text " + phone + ".", false);
        fallbackMailto(form, cfg, status);
      });
    });
  }

  var forms = document.querySelectorAll(".quote-form");
  if (!forms.length) { return; }
  for (var i = 0; i < forms.length; i++) { wire(forms[i]); }
  prefill();
})();
