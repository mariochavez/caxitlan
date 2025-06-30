import "$styles/index.css"
import "$styles/syntax-highlighting.css"
import * as Turbo from "@hotwired/turbo"
import { Application } from "@hotwired/stimulus"

/**
 * Adds support for declarative shadow DOM. Requires your HTML <head> to include:
 * `<meta name="turbo-cache-control" content="no-cache" />`
 */
import * as TurboShadow from "turbo-shadow"

/**
 * Uncomment the line below to add transition animations when Turbo navigates.
 * Use data-turbo-transition="false" on your <main> element for pages where
 * you don't want any transition animation.
 */
// import "./turbo_transitions.js"

// Import all JavaScript & CSS files from src/_components
import components from "$components/**/*.{js,jsx,js.rb,css}"

window.Stimulus = Application.start()

import controllers from "./controllers/**/*.{js,js.rb}"
Object.entries(controllers).forEach(([filename, controller]) => {
  if (filename.includes("_controller.") || filename.includes("-controller.")) {
    const identifier = filename.replace("./controllers/", "")
      .replace(/[_-]controller\..*$/, "")
      .replace(/_/g, "-")
      .replace(/\//g, "--")

    Stimulus.register(identifier, controller.default)
  }
})

// Fix HTTP URLs in production
if (window.location.protocol === 'https:') {
  document.addEventListener('turbo:before-fetch-request', (event) => {
    console.log(event.detail)
    const url = new URL(event.detail.url.href);
    if (url.protocol === 'http:' && url.hostname === window.location.hostname) {
      url.protocol = 'https:';
      event.detail.fetchOptions.url = url.toString();
    }
  });
}

// Set up Turbo event listeners to track internal navigation
document.addEventListener('turbo:before-visit', (event) => {
  // Set a flag in session storage before navigating
  sessionStorage.setItem('internal-navigation', 'true');
});

// Clear the flag on external navigation or page unload
window.addEventListener('beforeunload', (event) => {
  // Only clear if navigating away from the site
  const activeElement = document.activeElement;
  if (activeElement && activeElement.tagName === 'A') {
    try {
      const linkUrl = new URL(activeElement.href);
      const currentUrl = new URL(window.location.href);

      if (linkUrl.origin !== currentUrl.origin) {
        sessionStorage.removeItem('internal-navigation');
      }
    } catch (e) {
      // Invalid URL, clear the flag
      sessionStorage.removeItem('internal-navigation');
    }
  }
});
