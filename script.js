// Submissions go to Formspree → forwarded to jasonm@coaibakersfield.com
// To activate: go to formspree.io, sign up free, create a form,
// then paste your endpoint URL below (looks like https://formspree.io/f/abcxyz)

const FORMSPREE_URL = "https://formspree.io/f/xzdljbvp";
const NOTIFY_EMAIL  = "jasonm@coaibakersfield.com";

const form          = document.getElementById("onboardForm");
const panels        = Array.from(document.querySelectorAll(".panel"));
const navItems      = Array.from(document.querySelectorAll(".step-item"));
const progressFill  = document.getElementById("progressFill");
const progressLabel = document.getElementById("progressLabel");
const backBtn       = document.getElementById("backBtn");
const nextBtn       = document.getElementById("nextBtn");
const submitBtn     = document.getElementById("submitBtn");

const TOTAL = panels.length - 1;
let current = 1;

function showStep(n) {
  panels.forEach(p => p.classList.toggle("active", Number(p.dataset.step) === n));

  navItems.forEach(item => {
    const s = Number(item.dataset.for);
    item.classList.remove("active", "done");
    if (s === n)      item.classList.add("active");
    else if (s < n)   item.classList.add("done");
  });

  const pct = (Math.min(n, TOTAL) / TOTAL) * 100;
  progressFill.style.width = `${pct}%`;
  progressLabel.textContent = n > TOTAL ? "Complete" : `Step ${n} of ${TOTAL}`;

  backBtn.classList.toggle("hidden",  n === 1 || n > TOTAL);
  nextBtn.classList.toggle("hidden",  n >= TOTAL);
  submitBtn.classList.toggle("hidden", n !== TOTAL);
}

function validateCurrent() {
  const panel = panels.find(p => Number(p.dataset.step) === current);
  const required = panel.querySelectorAll("[required]");
  let ok = true;
  let firstBad = null;
  required.forEach(el => {
    const empty = el.value.trim() === "";
    el.classList.toggle("invalid", empty);
    if (empty && !firstBad) firstBad = el;
    if (empty) ok = false;
  });
  if (firstBad) firstBad.focus();
  return ok;
}

form.addEventListener("input", e => e.target.classList.remove("invalid"));

nextBtn.addEventListener("click", () => {
  if (!validateCurrent()) return;
  current = Math.min(current + 1, TOTAL);
  showStep(current);
  window.scrollTo({ top: 0, behavior: "smooth" });
});

backBtn.addEventListener("click", () => {
  current = Math.max(current - 1, 1);
  showStep(current);
  window.scrollTo({ top: 0, behavior: "smooth" });
});

form.addEventListener("submit", async e => {
  e.preventDefault();
  if (!validateCurrent()) return;

  submitBtn.disabled = true;
  submitBtn.textContent = "Sending…";

  const data = new FormData(form);

  // If endpoint not set yet, fall back to mailto
  if (FORMSPREE_URL.includes("YOUR_FORM_ID")) {
    fallbackMailto(data);
    return;
  }

  try {
    const res = await fetch(FORMSPREE_URL, {
      method: "POST",
      headers: { Accept: "application/json" },
      body: data,
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || "submit failed");

    current = TOTAL + 1;
    showStep(current);
    window.scrollTo({ top: 0, behavior: "smooth" });
  } catch (err) {
    console.error("Submission error:", err);
    fallbackMailto(data);
  }
});

function fallbackMailto(data) {
  // Builds a pre-filled email so nothing is lost even if Web3Forms isn't set up yet
  const skip = new Set(["_subject", "_replyto"]);
  const lines = [];
  for (const [k, v] of data.entries()) {
    if (!skip.has(k)) lines.push(`${k.replace(/_/g, " ").toUpperCase()}: ${v}`);
  }
  const business = data.get("business_name") || "New Customer";
  window.location.href =
    `mailto:${NOTIFY_EMAIL}` +
    `?subject=${encodeURIComponent("New Onboarding — " + business)}` +
    `&body=${encodeURIComponent(lines.join("\n\n"))}`;

  // Still show success screen
  current = TOTAL + 1;
  showStep(current);
}

showStep(current);
