import { Controller } from "@hotwired/stimulus"

export default class extends Controller {
  static targets = ["canvas"]
  static values = {
    photos: Array
  }

  connect() {
    console.log("Photo controller connected")

    // Bind event handlers to preserve the 'this' context
    this.pageshowHandler = this.pageshowHandler.bind(this);
    this.turboLoadHandler = this.turboLoadHandler.bind(this);
    this.handleMouseDown = this.handleMouseDown.bind(this);
    this.handleMouseMove = this.handleMouseMove.bind(this);
    this.handleMouseUp = this.handleMouseUp.bind(this);
    this.handleMouseLeave = this.handleMouseLeave.bind(this);
    this.handleTouchStart = this.handleTouchStart.bind(this);
    this.handleTouchMove = this.handleTouchMove.bind(this);
    this.handleTouchEnd = this.handleTouchEnd.bind(this);
    this.handleTouchCancel = this.handleTouchCancel.bind(this);
    this.handleButtonClick = this.handleButtonClick.bind(this);
    this.preventDefaultScroll = this.preventDefaultScroll.bind(this);

    // Initialize the component
    this.createPhotoFrames();
    this.centerCanvas();
    this.setupDragNavigation();
    this.setupInteractiveElements();
    this.disableDefaultScrolling();

    // Add event listeners
    window.addEventListener('pageshow', this.pageshowHandler);
    document.addEventListener('turbo:load', this.turboLoadHandler);
  }

  // Event handler for pageshow event
  pageshowHandler(event) {
    // If the page is loaded from cache (back button navigation)
    if (event.persisted) {
      this.centerCanvas();
    }
  }

  // Event handler for turbo:load event
  turboLoadHandler() {
    this.centerCanvas();
  }

  disconnect() {
    console.log("Photo controller disconnected");

    // Clean up event listeners from window/document
    window.removeEventListener('pageshow', this.pageshowHandler);
    document.removeEventListener('turbo:load', this.turboLoadHandler);

    // Clean up mouse event handlers
    document.removeEventListener('mousedown', this.handleMouseDown);
    document.removeEventListener('mousemove', this.handleMouseMove);
    document.removeEventListener('mouseup', this.handleMouseUp);
    document.removeEventListener('mouseleave', this.handleMouseLeave);

    // Clean up touch event handlers
    document.removeEventListener('touchstart', this.handleTouchStart);
    document.removeEventListener('touchmove', this.handleTouchMove);
    document.removeEventListener('touchend', this.handleTouchEnd);
    document.removeEventListener('touchcancel', this.handleTouchCancel);

    // Clean up scroll prevention
    window.removeEventListener('wheel', this.preventDefaultScroll, { passive: false });
    window.removeEventListener('touchmove', this.preventDefaultScroll, { passive: false });
    window.removeEventListener('keydown', this.preventDefaultScroll);

    // Clean up button click handlers
    const buttons = this.canvasTarget.querySelectorAll('a, button, .title-frame a');
    buttons.forEach(button => {
      button.removeEventListener('click', this.handleButtonClick);
    });

    // Reset cursor style if needed
    document.body.classList.remove('cursor-grabbing');
    document.body.classList.remove('cursor-grab');

    // Clean up animation frames
    if (this.smoothScrollCleanup) {
      this.smoothScrollCleanup();
    }

    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    if (this.smoothScrollFrameId) {
      cancelAnimationFrame(this.smoothScrollFrameId);
      this.smoothScrollFrameId = null;
    }
  }

  // New method to disable default scrolling
  disableDefaultScrolling() {
    // Prevent wheel scrolling
    window.addEventListener('wheel', this.preventDefaultScroll, { passive: false });

    // Prevent keyboard scrolling (arrow keys, space, page up/down)
    window.addEventListener('keydown', this.preventDefaultScroll);

    // Prevent touchmove scrolling (for mobile)
    window.addEventListener('touchmove', this.preventDefaultScroll, { passive: false });
  }

  // Handler to prevent default scroll behavior
  preventDefaultScroll(e) {
    // Allow scrolling on form elements and interactive elements
    const isFormElement = e.target.closest('input, textarea, select');
    const isInteractive = e.target.closest('a, button, .title-frame a, [data-interactive="true"]');

    if (isFormElement || isInteractive) {
      return;
    }

    // For arrow key scrolling
    if (e.type === 'keydown') {
      const scrollKeys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'PageUp', 'PageDown', 'Home', 'End'];
      if (scrollKeys.includes(e.code)) {
        e.preventDefault();
      }
      return;
    }

    // For wheel and touchmove
    e.preventDefault();
  }

  createPhotoFrames() {
    this.photosValue.forEach(photo => {
      const frame = document.createElement('div')
      frame.className = 'photo-frame'
      frame.style.left = `${photo.x}px`
      frame.style.top = `${photo.y}px`

      // Set dimensions based on aspect ratio
      if (photo.aspect_ratio === 'portrait') {
        frame.style.width = '290px'
        frame.style.height = '360px'
      } else {
        // For landscape photos
        frame.style.width = '360px'
        frame.style.height = '290px'
      }

      const img = document.createElement('img')
      img.src = photo.image
      img.alt = photo.title

      const content = document.createElement('div')
      content.className = 'photo-content'

      const title = document.createElement('h2')
      title.className = 'photo-title'
      title.textContent = photo.title

      const description = document.createElement('p')
      description.className = 'photo-description'
      description.textContent = photo.description

      content.appendChild(title)
      content.appendChild(description)
      frame.appendChild(img)
      frame.appendChild(content)

      this.canvasTarget.appendChild(frame)
    })
  }

  centerCanvas() {
    // Schedule the centering with a slight delay to ensure DOM is fully loaded
    setTimeout(() => {
      // Calculate the center position - updated for the 25% larger canvas
      const canvasWidth = 3750  // 25% increase from 3000
      const canvasHeight = 2700 // 25% increase from 2160
      const centerX = (canvasWidth / 2) - (window.innerWidth / 2)
      const centerY = (canvasHeight / 2) - (window.innerHeight / 2)

      // Scroll to center with auto behavior to avoid animation conflicts
      window.scrollTo({
        left: centerX,
        top: centerY,
        behavior: 'auto'
      })
    }, 100)
  }

  setupInteractiveElements() {
    // Find all interactive elements inside the canvas
    const buttons = this.canvasTarget.querySelectorAll('a, button, .title-frame a');

    // Add click handlers to ensure they work properly
    buttons.forEach(button => {
      button.addEventListener('click', this.handleButtonClick);

      // Add a data attribute to mark as interactive element
      button.setAttribute('data-interactive', 'true');

      // Make sure cursor is pointer
      button.style.cursor = 'pointer';
    });
  }

  handleButtonClick(e) {
    // If we were dragging (past threshold), prevent click on the first mouseup
    if (this.wasDragging) {
      this.wasDragging = false;
      e.preventDefault();
      e.stopPropagation();
      return false;
    }

    // Ensure event propagation stops here
    e.stopPropagation();

    // Allow the click to proceed naturally
    return true;
  }

  setupDragNavigation() {
    // We'll use the document as our draggable area
    this.isDragging = false;
    this.isThresholdMet = false; // Flag to check if movement threshold is met
    this.wasDragging = false; // Flag to track if we were dragging (for click prevention)
    this.startX = 0;
    this.startY = 0;
    this.scrollStartX = 0;
    this.scrollStartY = 0;
    this.lastX = 0;
    this.lastY = 0;
    this.lastTimestamp = 0;
    this.velocityX = 0;
    this.velocityY = 0;
    this.animationFrameId = null;
    this.smoothScrollFrameId = null;
    this.damping = 0.95;
    this.moveThreshold = 5; // Pixel threshold before confirming drag
    this.smoothingFactor = 0.3; // Adjust this value between 0 and 1 (higher = smoother but less responsive)

    // Track the current target position
    this.currentTargetX = 0;
    this.currentTargetY = 0;

    // Animation loop for continuous smooth scrolling
    const smoothScrollLoop = () => {
      if (this.isDragging && this.isThresholdMet) {
        // Get current position
        const currentX = window.scrollX;
        const currentY = window.scrollY;

        // Calculate the distance to move with smoothing
        const moveX = (this.currentTargetX - currentX) * this.smoothingFactor;
        const moveY = (this.currentTargetY - currentY) * this.smoothingFactor;

        // Apply the scroll if there's any significant movement
        if (Math.abs(moveX) > 0.1 || Math.abs(moveY) > 0.1) {
          window.scrollBy(moveX, moveY);
        }
      }

      // Continue the animation loop
      this.smoothScrollFrameId = requestAnimationFrame(smoothScrollLoop);
    };

    // Start the animation loop
    this.smoothScrollFrameId = requestAnimationFrame(smoothScrollLoop);

    // Clean up animation when component disconnects
    this.smoothScrollCleanup = () => {
      if (this.smoothScrollFrameId) {
        cancelAnimationFrame(this.smoothScrollFrameId);
        this.smoothScrollFrameId = null;
      }
    };

    // Grab cursor styling
    document.body.classList.add('cursor-grab');

    // Add event listeners
    document.addEventListener('mousedown', this.handleMouseDown, { passive: false });
    document.addEventListener('mousemove', this.handleMouseMove, { passive: false });
    document.addEventListener('mouseup', this.handleMouseUp);
    document.addEventListener('mouseleave', this.handleMouseLeave);

    document.addEventListener('touchstart', this.handleTouchStart, { passive: false });
    document.addEventListener('touchmove', this.handleTouchMove, { passive: false });
    document.addEventListener('touchend', this.handleTouchEnd);
    document.addEventListener('touchcancel', this.handleTouchCancel);
  }

  // Mouse event handlers
  handleMouseDown(e) {
    // Check if target is or is inside an interactive element
    const isInteractive = e.target.closest('a, button, .title-frame a, [data-interactive="true"]');

    // Avoid dragging when clicking on interactive elements
    if (isInteractive) {
      // Don't call preventDefault() for interactive elements
      return;
    }

    // Only initialize dragging state, don't start drag yet
    this.isDragging = true;
    this.isThresholdMet = false;
    this.wasDragging = false;

    this.startX = e.clientX;
    this.startY = e.clientY;
    this.scrollStartX = window.scrollX;
    this.scrollStartY = window.scrollY;

    this.lastX = e.clientX;
    this.lastY = e.clientY;
    this.lastTimestamp = Date.now();

    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    e.preventDefault();
  }

  handleMouseMove(e) {
    if (!this.isDragging) return;

    // Calculate distance moved
    const dx = Math.abs(e.clientX - this.startX);
    const dy = Math.abs(e.clientY - this.startY);

    // Check if movement threshold is met
    if (!this.isThresholdMet) {
      if (dx > this.moveThreshold || dy > this.moveThreshold) {
        this.isThresholdMet = true;
        this.wasDragging = true;
        document.body.classList.remove('cursor-grab');
        document.body.classList.add('cursor-grabbing');
      } else {
        // Don't scroll yet if threshold not met
        return;
      }
    }

    const now = Date.now();
    const timeElapsed = now - this.lastTimestamp;

    if (timeElapsed > 0) {
      this.velocityX = (this.lastX - e.clientX) / timeElapsed * 15;
      this.velocityY = (this.lastY - e.clientY) / timeElapsed * 15;
    }

    this.lastX = e.clientX;
    this.lastY = e.clientY;
    this.lastTimestamp = now;

    // Update target position - the animation loop will handle the actual scrolling
    this.currentTargetX = this.scrollStartX - (e.clientX - this.startX);
    this.currentTargetY = this.scrollStartY - (e.clientY - this.startY);

    e.preventDefault();
  }

  handleMouseUp(e) {
    if (this.isDragging) {
      this.isDragging = false;
      document.body.classList.remove('cursor-grabbing');
      document.body.classList.add('cursor-grab');

      // Only apply inertia if threshold was met
      if (this.isThresholdMet) {
        this.applyInertia(this.velocityX, this.velocityY, this.damping);
      }
    }
  }

  handleMouseLeave() {
    if (this.isDragging) {
      this.isDragging = false;
      document.body.classList.remove('cursor-grabbing');
      document.body.classList.add('cursor-grab');
    }
  }

  // Touch event handlers
  handleTouchStart(e) {
    // Check if target is or is inside an interactive element
    const isInteractive = e.target.closest('a, button, .title-frame a, [data-interactive="true"]');

    // Don't handle multi-touch or touches on interactive elements
    if (e.touches.length !== 1 || isInteractive) {
      // Don't call preventDefault for interactive elements
      return;
    }

    const touch = e.touches[0];

    this.isDragging = true;
    this.isThresholdMet = false;
    this.wasDragging = false;
    this.startX = touch.clientX;
    this.startY = touch.clientY;
    this.scrollStartX = window.scrollX;
    this.scrollStartY = window.scrollY;

    this.lastX = touch.clientX;
    this.lastY = touch.clientY;
    this.lastTimestamp = Date.now();

    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    // Call preventDefault only for non-interactive elements
    e.preventDefault();
  }

  handleTouchMove(e) {
    if (!this.isDragging || e.touches.length !== 1) return;

    const touch = e.touches[0];

    // Calculate distance moved
    const dx = Math.abs(touch.clientX - this.startX);
    const dy = Math.abs(touch.clientY - this.startY);

    // Check if movement threshold is met
    if (!this.isThresholdMet) {
      if (dx > this.moveThreshold || dy > this.moveThreshold) {
        this.isThresholdMet = true;
        this.wasDragging = true;
      } else {
        // Don't scroll yet if threshold not met
        return;
      }
    }

    const now = Date.now();
    const timeElapsed = now - this.lastTimestamp;

    if (timeElapsed > 0) {
      this.velocityX = (this.lastX - touch.clientX) / timeElapsed * 15;
      this.velocityY = (this.lastY - touch.clientY) / timeElapsed * 15;
    }

    this.lastX = touch.clientX;
    this.lastY = touch.clientY;
    this.lastTimestamp = now;

    // Update target position - the animation loop will handle the actual scrolling
    this.currentTargetX = this.scrollStartX - (touch.clientX - this.startX);
    this.currentTargetY = this.scrollStartY - (touch.clientY - this.startY);

    e.preventDefault();
  }

  handleTouchEnd() {
    if (this.isDragging) {
      this.isDragging = false;

      // Only apply inertia if threshold was met
      if (this.isThresholdMet) {
        this.applyInertia(this.velocityX, this.velocityY, this.damping);
      }
    }
  }

  handleTouchCancel() {
    this.isDragging = false;
  }

  applyInertia(velocityX, velocityY, damping) {
    // Reset the dragging state
    this.isThresholdMet = false;

    // Set initial velocity
    let currentVelocityX = velocityX;
    let currentVelocityY = velocityY;

    // Store current position
    let lastScrollX = window.scrollX;
    let lastScrollY = window.scrollY;

    const animate = () => {
      // Apply damping to slow down the velocity
      currentVelocityX *= damping;
      currentVelocityY *= damping;

      // Stop when velocity is negligible
      if (Math.abs(currentVelocityX) < 0.2 && Math.abs(currentVelocityY) < 0.2) {
        if (this.animationFrameId) {
          cancelAnimationFrame(this.animationFrameId);
          this.animationFrameId = null;
        }
        return;
      }

      // Apply smooth scroll with inertia
      window.scrollBy(currentVelocityX, currentVelocityY);

      // Detect if we actually moved (hitting boundaries will prevent movement)
      const newScrollX = window.scrollX;
      const newScrollY = window.scrollY;

      // Check if we've hit boundaries
      if (newScrollX === lastScrollX || newScrollX <= 0 || newScrollX >= document.documentElement.scrollWidth - window.innerWidth) {
        currentVelocityX = 0;
      }

      if (newScrollY === lastScrollY || newScrollY <= 0 || newScrollY >= document.documentElement.scrollHeight - window.innerHeight) {
        currentVelocityY = 0;
      }

      // Update last position
      lastScrollX = newScrollX;
      lastScrollY = newScrollY;

      // Continue animation
      this.animationFrameId = requestAnimationFrame(animate);
    };

    // Start the inertia animation
    this.animationFrameId = requestAnimationFrame(animate);
  }
}
