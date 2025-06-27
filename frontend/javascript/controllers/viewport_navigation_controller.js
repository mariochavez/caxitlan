import { Controller } from "@hotwired/stimulus"

export default class extends Controller {
  static targets = ["canvas"]
  static values = {
    initialBox: { type: String, default: "box-2" }
  }

  connect() {
    // Center on initial box after a brief delay
    setTimeout(() => {
      this.scrollToBox(this.initialBoxValue)
    }, 100)
  }

  // Public method to scroll to a specific box
  scrollToBox(boxId) {
    // Look for the box by its id attribute
    const box = this.element.querySelector(`#${boxId}`)
    if (!box) {
      console.warn(`Box with id "${boxId}" not found`)
      return
    }

    const container = this.element
    const boxRect = box.getBoundingClientRect()
    const containerRect = container.getBoundingClientRect()

    const targetX = box.offsetLeft - (containerRect.width / 2) + (boxRect.width / 2)
    const targetY = box.offsetTop - (containerRect.height / 2) + (boxRect.height / 2)

    // Smooth scroll to box
    container.scrollTo({
      left: targetX,
      top: targetY,
      behavior: 'smooth'
    })
  }

  centerViewport() {
    const canvas = this.canvasTarget

    // Calculate center position
    const centerX = (canvas.offsetWidth - this.element.offsetWidth) / 2
    const centerY = (canvas.offsetHeight - this.element.offsetHeight) / 2

    // Smooth scroll to center
    this.element.scrollTo({
      left: centerX,
      top: centerY,
      behavior: 'smooth'
    })
  }
}
