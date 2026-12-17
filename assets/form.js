/* Quote form: client-side validation + honeypot + static-host endpoint,
 * with a mailto/sms fallback if JS is off or the endpoint is unavailable.
 * The form endpoint is baked into the HTML action attribute at build time
 * from site.config.json (form_endpoint); no JS configuration needed. */
(function () {
  "use strict";

  var form = document.getElementById("quote-form");
  if (!form) { return; }

  var status = document.getElementById("form-status");
  var phone = "(740) 438-7111";          /* replaced at build time */
  var email = "matthewisham06@gmail.com";          /* replaced at build time */
  var PLACEHOLDER = /^\[PLACEHOLDER|{{/;

  /* Pre-fill from the price finder: contact.html?service=...&repair=... */
  (function prefill() {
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
  })();

  function say(msg, ok) {
    status.textContent = msg;
    status.className = "form-status " + (ok ? "ok" : "err");
  }

  function endpointConfigured() {
    var action = form.getAttribute("action") || "";
    /* Empty or still a placeholder (draft build) -> use the fallback. */
    return action.indexOf("http") === 0 && !PLACEHOLDER.test(action);
  }

  function summary() {
    var data = new FormData(form);
    var lines = ["Quote request", ""];
    ["name", "phone", "email", "town", "service", "device", "handoff", "when", "message"].forEach(function (k) {
      var v = (data.get(k) || "").toString().trim();
      if (v) { lines.push(k + ": " + v); }
    });
    return lines.join("\n");
  }

  function fallbackMailto() {
    var subject = encodeURIComponent("Booking request - Isham PC & Phone Repair");
    var body = encodeURIComponent(summary());
    window.location.href = "mailto:" + email + "?subject=" + subject + "&body=" + body;
    say("The form handler is not set up on this preview. We have opened your email app with your message instead - or call/text " + phone + ". (If nothing opened, email " + email + ".)", true);
  }

  form.addEventListener("submit", function (ev) {
    /* Honeypot: if the hidden field is filled, pretend success, do nothing. */
    var hp = form.querySelector('input[name="website"]');
    if (hp && hp.value) { ev.preventDefault(); say("Thank you! We will be in touch.", true); return; }

    /* Client-side validation */
    var bad = [];
    ["q-name", "q-phone", "q-message"].forEach(function (id) {
      var el = document.getElementById(id);
      var ok = el.value.trim().length > 0;
      el.setAttribute("aria-invalid", ok ? "false" : "true");
      if (!ok) { bad.push(el); }
    });
    if (bad.length) {
      ev.preventDefault();
      say("Please fill in your name, phone number, and a short description of the problem.", false);
      bad[0].focus();
      return;
    }

    if (!endpointConfigured()) {
      ev.preventDefault();
      fallbackMailto();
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
      say("Thank you! Your quote request was sent. We will reply to confirm your price in writing. You can also call or text " + phone + ".", true);
      form.reset();
    }).catch(function () {
      say("The form could not be sent. Opening your email app instead - or call/text " + phone + ".", false);
      fallbackMailto();
    });
  });
})();