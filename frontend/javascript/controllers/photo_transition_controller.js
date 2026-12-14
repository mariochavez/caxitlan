import { Controller } from "@hotwired/stimulus"

// Grid photo → its place in the sequence. On click the thumbnail is named
// `foto` for the view transition; just before Turbo renders the sequence, the
// matching figure's photo gets the same name, so the thumbnail grows into it.
// Only one element per page carries the name, and both are cleared on load.
export default class extends Controller {

  name() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

    const id = this.element.dataset.foto
    this.element.querySelector("picture")?.style.setProperty("view-transition-name", "foto")

    document.addEventListener("turbo:before-render", (event) => {
      const target = event.detail.newBody.querySelector(`[id="${CSS.escape(id)}"] picture`)
      target?.style.setProperty("view-transition-name", "foto")
    }, { once: true })
  }
}

// Clear any leftover names once a page has loaded (also covers restored
// snapshots from the Turbo cache).
document.addEventListener("turbo:load", () => {
  requestAnimationFrame(() => {
    document.querySelectorAll("picture[style*='view-transition-name']")
      .forEach((element) => element.style.removeProperty("view-transition-name"))
  })
})
