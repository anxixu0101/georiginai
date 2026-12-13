"use strict";

const productionDomain = ["georiginai.com", "www.georiginai.com"].includes(location.hostname);
const signups = document.querySelectorAll("[data-signup]");
let embeddedForm;
let mailerReady;
let pending;

function setFormStatus(form, message, state = "") {
  const status = form.querySelector(".form-status");
  status.dataset.state = state;
  status.textContent = message;
}

function finishSignup(message, state) {
  if (!pending) return;
  const { form, input, button, timeout } = pending;
  pending = undefined;
  window.clearTimeout(timeout);
  input.disabled = false;
  button.disabled = false;
  if (state === "success") form.reset();
  setFormStatus(form, message, state);
}

if (productionDomain) {
  document.body.append(document.querySelector("#mailerlite-embed").content.cloneNode(true));
  embeddedForm = document.querySelector("#mlb2-35246848 form");
  window.ml_webform_success_35246848 = () => {
    finishSignup("Thanks for joining the Easing-Point waitlist!", "success");
    window.dispatchEvent(new CustomEvent("ml:subscribed"));
  };

  mailerReady = new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://groot.mailerlite.com/js/w/webforms.min.js?v176e10baa5e7ed80d35ae235be3d5024";
    // MailerLite loads its form runtime after the initial embed script.
    const poll = window.setInterval(() => {
      if (typeof window.ml_jQuery === "function") finish(true);
    }, 100);
    const timeout = window.setTimeout(() => finish(false), 10000);

    function finish(ready) {
      window.clearInterval(poll);
      window.clearTimeout(timeout);
      resolve(ready);
    }

    script.onerror = () => finish(false);
    document.head.append(script);
  });

  window.epMailerReady = mailerReady;
  fetch("https://assets.mailerlite.com/jsonp/2012891/forms/175487235024487650/takel")
    .catch(() => {});

  window.plausible = window.plausible || function () {
    (window.plausible.q = window.plausible.q || []).push(arguments);
  };
  window.plausible.init = window.plausible.init || function (options) {
    window.plausible.o = options || {};
  };
  window.plausible.init();
  const analytics = document.createElement("script");
  analytics.async = true;
  analytics.src = "https://plausible.io/js/pa-VtGymhXEd_t_UzvUQD2xo.js";
  document.head.append(analytics);
}

signups.forEach((form) => {
  const input = form.querySelector("input[type='email']");
  const button = form.querySelector("button[type='submit']");

  input.addEventListener("input", () => {
    input.removeAttribute("aria-invalid");
    if (!pending) setFormStatus(form, "");
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    input.value = input.value.trim();

    if (!input.checkValidity()) {
      input.setAttribute("aria-invalid", "true");
      setFormStatus(form, "Enter a valid email address.", "error");
      input.focus();
      return;
    }

    if (!productionDomain) {
      form.reset();
      setFormStatus(form, "Preview complete. Live signup is on georiginai.com.", "preview");
      return;
    }

    if (pending) {
      setFormStatus(form, "Another submission is in progress. Try again in a moment.", "error");
      return;
    }

    const email = input.value;
    input.disabled = true;
    button.disabled = true;
    pending = { form, input, button };
    setFormStatus(form, "Submitting…");

    if (!await mailerReady) {
      finishSignup("Signup is temporarily unavailable. Refresh the page and try again.", "error");
      return;
    }

    pending.timeout = window.setTimeout(() => {
      finishSignup("We couldn’t confirm your signup. Please try again.", "error");
    }, 18000);

    embeddedForm.querySelector("input[type='email']").value = email;
    embeddedForm.querySelector("button[type='submit']").click();
  });
});
