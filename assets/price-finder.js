/* Price finder (pricing page): device type -> repair -> starting-at price,
 * with a "Book this repair" link that pre-fills the booking form.
 * Data is baked into the page at build time from site.config.json (prices);
 * no external requests. Without JavaScript the finder stays hidden and the
 * full price tables below it still show every price. */
(function () {
  "use strict";

  var box = document.getElementById("price-finder");
  var dataEl = document.getElementById("price-data");
  if (!box || !dataEl) { return; }

  var groups;
  try { groups = JSON.parse(dataEl.textContent); } catch (e) { return; }
  if (!groups || !groups.length) { return; }

  var cat = document.getElementById("pf-category");
  var rep = document.getElementById("pf-repair");
  var out = document.getElementById("pf-result");
  var contact = "/isham-repair-site/contact.html";   /* replaced at build time */

  function option(sel, value, text) {
    var o = document.createElement("option");
    o.value = value;
    o.textContent = text;
    sel.appendChild(o);
  }

  groups.forEach(function (g, i) { option(cat, String(i), g.category); });

  function fillRepairs() {
    rep.innerHTML = "";
    groups[+cat.value].items.forEach(function (it, i) { option(rep, String(i), it.name); });
    show();
  }

  function show() {
    var g = groups[+cat.value];
    var it = g.items[+rep.value];
    if (!it) { out.textContent = ""; return; }
    var q = "?service=" + encodeURIComponent(g.service) + "&repair=" + encodeURIComponent(it.name);
    out.innerHTML = "";
    var p = document.createElement("p");
    p.className = "pf-price";
    p.textContent = it.name + ": " + it.price;
    var note = document.createElement("p");
    note.textContent = /\$/.test(it.price)
      ? "Starting-at price before sales tax. We confirm your exact price in writing before any work starts."
      : "Text us your model and the problem for a quote. We confirm your exact price in writing before any work starts.";
    var a = document.createElement("a");
    a.className = "btn btn-call";
    a.href = contact + q + "#quote-form";
    a.textContent = "Book this repair";
    out.appendChild(p);
    out.appendChild(note);
    out.appendChild(a);
  }

  cat.addEventListener("change", fillRepairs);
  rep.addEventListener("change", show);
  fillRepairs();
  box.hidden = false;
})();
