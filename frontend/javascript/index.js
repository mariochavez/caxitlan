import "$styles/index.css"
import "@hotwired/turbo"
import { Application } from "@hotwired/stimulus"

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

// Controllers that change the DOM undo it before Turbo caches the page.
document.addEventListener("turbo:before-cache", () => {
  window.Stimulus.controllers.forEach((controller) => controller.teardown?.())
})
