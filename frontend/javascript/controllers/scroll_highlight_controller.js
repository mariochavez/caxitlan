import { Controller } from "@hotwired/stimulus"

export default class extends Controller {
  static targets = ["item"]
  static classes = ["active", "inactive"]

  connect() {
    // Set initial state for all items
    this.itemTargets.forEach(item => {
      if (this.hasInactiveClass) {
        item.classList.add(...this.inactiveClasses)
      }
    })

    // Track current index
    this.currentIndex = 0

    // Bind handlers
    this.handleScrollHandler = this.throttle(this.updateOpacity.bind(this), 50)
    this.handleKeydownHandler = this.handleKeydown.bind(this)

    // Add event listeners
    this.element.addEventListener('scroll', this.handleScrollHandler)
    this.element.addEventListener('keydown', this.handleKeydownHandler)

    // Make the container focusable
    this.element.setAttribute('tabindex', '0')

    // Initial update
    setTimeout(() => {
      this.updateOpacity()
    }, 100)
  }

  disconnect() {
    this.element.removeEventListener('scroll', this.handleScrollHandler)
    this.element.removeEventListener('keydown', this.handleKeydownHandler)
  }

  handleKeydown(event) {
    switch (event.key) {
      case 'ArrowLeft':
        event.preventDefault()
        this.navigateToPrevious()
        break
      case 'ArrowRight':
        event.preventDefault()
        this.navigateToNext()
        break
    }
  }

  navigateToPrevious() {
    if (this.currentIndex > 0) {
      this.currentIndex--
      this.scrollToItem(this.currentIndex)
    }
  }

  navigateToNext() {
    if (this.currentIndex < this.itemTargets.length - 1) {
      this.currentIndex++
      this.scrollToItem(this.currentIndex)
    }
  }

  scrollToItem(index) {
    const item = this.itemTargets[index]
    if (item) {
      this.itemTargets.forEach((itm) => {
        itm.classList.remove(this.activeClass)
        itm.classList.add(this.inactiveClass)
      });

      item.classList.remove(this.inactiveClass)
      item.classList.add(this.activeClass)

      item.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest'
      })
    }
  }

  updateOpacity() {
    const containerRect = this.element.getBoundingClientRect()
    const containerCenter = containerRect.left + containerRect.width / 2

    let closestItem = null
    let closestDistance = Infinity
    let closestIndex = 0

    // First pass: find the closest item
    this.itemTargets.forEach((item, index) => {
      const itemRect = item.getBoundingClientRect()
      const itemCenter = itemRect.left + itemRect.width / 2
      const distance = Math.abs(containerCenter - itemCenter)

      if (distance < closestDistance) {
        closestDistance = distance
        closestItem = item
        closestIndex = index
      }
    })

    // Second pass: apply classes
    this.itemTargets.forEach((item, index) => {
      // Remove all classes first
      if (this.hasActiveClass) {
        item.classList.remove(...this.activeClasses)
      }
      if (this.hasInactiveClass) {
        item.classList.remove(...this.inactiveClasses)
      }

      // Apply appropriate classes
      if (index === closestIndex && closestDistance < 200) {
        if (this.hasActiveClass) {
          item.classList.add(...this.activeClasses)
        }
      } else {
        if (this.hasInactiveClass) {
          item.classList.add(...this.inactiveClasses)
        }
      }
    })

    // Update current index
    this.currentIndex = closestIndex
  }

  throttle(func, wait) {
    let timeout
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout)
        func(...args)
      }
      clearTimeout(timeout)
      timeout = setTimeout(later, wait)
    }
  }
}
