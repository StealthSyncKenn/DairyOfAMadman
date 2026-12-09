(() => {
  "use strict";

  // Site-wide footer: keeps the copyright year current and builds the contact link.
  // The address is stored encoded so it never appears as plain text in the page source,
  // which keeps it away from scrapers that only read HTML.
  const encodedEmail = "dmlzaW9uc291bmRAcHJvdG9uLm1l";

  document.querySelectorAll("[data-year]").forEach(year => {
    year.textContent = String(new Date().getFullYear());
  });

  document.querySelectorAll("[data-email]").forEach(placeholder => {
    const address = atob(encodedEmail);
    const link = document.createElement("a");
    link.href = "mailto:" + address;
    link.textContent = address;
    placeholder.replaceWith(link);
  });
})();
