import { Controller } from "@hotwired/stimulus"

// Fades items in once as they enter the screen: opacity 0 → 1 with an 8px
// rise (CSS, keyed off data-reveal-state). Items in view on arrival appear in
// a short stagger. Nothing happens under reduced motion, and items are only
// hidden after the controller connects, so without JS everything shows.
// Items already shown (a page restored from Turbo's cache) stay as they are.
export default class extends Controller {
  static targets = ["item"]
  static values = { stagger: { type: Number, default: 60 } }

  connect() {
    if (this.reducedMotion || !("IntersectionObserver" in window)) return

    this.observer = new IntersectionObserver(this.reveal.bind(this), {
      rootMargin: "0px 0px -6% 0px",
      threshold: 0.08
    })
    this.itemTargets
      .filter((item) => item.dataset.revealState !== "shown")
      .forEach((item) => {
        item.dataset.revealState = "hidden"
        this.observer.observe(item)
      })
  }

  disconnect() {
    this.observer?.disconnect()
  }

  // Before Turbo caches the page, show everything so a restored snapshot
  // never comes back blank.
  teardown() {
    this.observer?.disconnect()
    this.itemTargets.forEach((item) => (item.dataset.revealState = "shown"))
  }

  reveal(entries) {
    const arriving = entries.filter((entry) => entry.isIntersecting)
    arriving.forEach((entry, index) => {
      const item = entry.target
      item.style.setProperty("--reveal-delay", `${Math.min(index, 8) * this.staggerValue}ms`)
      item.dataset.revealState = "shown"
      this.observer.unobserve(item)
    })
  }

  get reducedMotion() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches
  }
}
