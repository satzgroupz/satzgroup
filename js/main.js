// Put the company email here. The contact form will then open the visitor's
// email app with their enquiry filled in, addressed to this email.
const CONTACT_EMAIL = "";

// Mobile menu
const toggle = document.querySelector(".nav-toggle");
const links = document.querySelector(".nav-links");
toggle.addEventListener("click", () => {
  const open = links.classList.toggle("open");
  toggle.setAttribute("aria-expanded", String(open));
  toggle.textContent = open ? "Close" : "Menu";
});

// Footer year
document.querySelector("#year").textContent = new Date().getFullYear();

// Contact form
const form = document.querySelector("#contact-form");
if (form) {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const status = document.querySelector("#form-status");
    if (!CONTACT_EMAIL) {
      status.textContent = "Online enquiries are not open yet, so your message was not sent.";
      return;
    }
    const data = new FormData(form);
    const subject = `Website enquiry: ${data.get("service")}`;
    const body = [
      `Name: ${data.get("name")}`,
      `Phone: ${data.get("phone")}`,
      `Email: ${data.get("email") || "-"}`,
      `Service: ${data.get("service")}`,
      "",
      data.get("message"),
    ].join("\r\n");
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    status.textContent = "Your email app should now open. Press send there to complete your enquiry.";
  });
}

// Home: cutaway house, highlights the part each point is about
const cutaway = document.querySelector(".cutaway-wrap");
const points = document.querySelectorAll(".points button");
points.forEach((button) => button.addEventListener("click", () => {
  cutaway.dataset.active = button.dataset.show;
  points.forEach((other) => other.setAttribute("aria-pressed", String(other === button)));
}));

// Home: solar estimator. Change these numbers to match your own systems.
const UNITS_PER_KW_PER_DAY = 4;
const ROOF_SQFT_PER_KW = [60, 100];
const units = document.querySelector("#units");
if (units) {
  const update = () => {
    const kw = Math.ceil((units.value / 30 / UNITS_PER_KW_PER_DAY) * 2) / 2; // rounded up to the next half kW
    const [low, high] = ROOF_SQFT_PER_KW.map((area) => (area * kw).toLocaleString("en-IN"));
    document.querySelector("#units-out").textContent = `${Number(units.value).toLocaleString("en-IN")} units`;
    document.querySelector("#est-size").textContent = `${kw} kW`;
    document.querySelector("#est-roof").textContent = `${low} to ${high} sq ft`;
  };
  units.addEventListener("input", update);
  update();
}
