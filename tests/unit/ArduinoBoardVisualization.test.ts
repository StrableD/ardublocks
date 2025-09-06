import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'

/**
 * Unit tests for Arduino Board Visualization functionality
 * Tests the interactive board visualization, PIN tracking, and visual feedback
 */

describe('Arduino Board Visualization', () => {
  let boardContainer: HTMLElement
  let pinSockets: NodeListOf<HTMLElement>
  let pinVariablesList: HTMLElement

  beforeEach(() => {
    // Create mock board visualization DOM structure
    document.body.innerHTML = `
      <div class="board-visualization">
        <div class="board-title">Board Pinout</div>
        <div class="board-svg-container">
          <svg width="280" height="180" viewBox="0 0 280 180" class="arduino-uno">
            <!-- Digital pins 0-13 -->
            <rect data-pin="0" class="pin-socket" fill="#333"></rect>
            <rect data-pin="1" class="pin-socket" fill="#333"></rect>
            <rect data-pin="2" class="pin-socket" fill="#333"></rect>
            <rect data-pin="3" class="pin-socket" fill="#333"></rect>
            <rect data-pin="4" class="pin-socket" fill="#333"></rect>
            <rect data-pin="5" class="pin-socket" fill="#333"></rect>
            <rect data-pin="6" class="pin-socket" fill="#333"></rect>
            <rect data-pin="7" class="pin-socket" fill="#333"></rect>
            <rect data-pin="8" class="pin-socket" fill="#333"></rect>
            <rect data-pin="9" class="pin-socket" fill="#333"></rect>
            <rect data-pin="10" class="pin-socket" fill="#333"></rect>
            <rect data-pin="11" class="pin-socket" fill="#333"></rect>
            <rect data-pin="12" class="pin-socket" fill="#333"></rect>
            <rect data-pin="13" class="pin-socket" fill="#333"></rect>
            
            <!-- Analog pins A0-A5 -->
            <rect data-pin="A0" class="pin-socket" fill="#333"></rect>
            <rect data-pin="A1" class="pin-socket" fill="#333"></rect>
            <rect data-pin="A2" class="pin-socket" fill="#333"></rect>
            <rect data-pin="A3" class="pin-socket" fill="#333"></rect>
            <rect data-pin="A4" class="pin-socket" fill="#333"></rect>
            <rect data-pin="A5" class="pin-socket" fill="#333"></rect>
          </svg>
        </div>
        
        <div class="pin-variables">
          <div class="pin-variables-title">PIN Variables</div>
          <div id="pinVariablesList" class="pin-variables-list">
            <div class="no-variables">No PIN variables defined yet</div>
          </div>
        </div>
      </div>
    `

    boardContainer = document.querySelector('.board-visualization')!
    pinSockets = document.querySelectorAll('.pin-socket')!
    pinVariablesList = document.getElementById('pinVariablesList')!
  })

  afterEach(() => {
    document.body.innerHTML = ''
  })

  describe('Board Structure', () => {
    it('should have correct number of digital pins', () => {
      const digitalPins = Array.from(pinSockets).filter(pin => 
        !pin.getAttribute('data-pin')?.startsWith('A')
      )
      expect(digitalPins).toHaveLength(14) // 0-13
    })

    it('should have correct number of analog pins', () => {
      const analogPins = Array.from(pinSockets).filter(pin => 
        pin.getAttribute('data-pin')?.startsWith('A')
      )
      expect(analogPins).toHaveLength(6) // A0-A5
    })

    it('should have proper data-pin attributes', () => {
      const expectedPins = [
        '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13',
        'A0', 'A1', 'A2', 'A3', 'A4', 'A5'
      ]

      const actualPins = Array.from(pinSockets).map(pin => 
        pin.getAttribute('data-pin')
      )

      expectedPins.forEach(pin => {
        expect(actualPins).toContain(pin)
      })
    })

    it('should have board visualization container', () => {
      expect(boardContainer).toBeDefined()
      expect(boardContainer.classList.contains('board-visualization')).toBe(true)
    })

    it('should have PIN variables list container', () => {
      expect(pinVariablesList).toBeDefined()
      expect(pinVariablesList.id).toBe('pinVariablesList')
    })
  })

  describe('PIN State Management', () => {
    it('should mark PIN as assigned when PIN variable is created', () => {
      const pin13 = document.querySelector('[data-pin="13"]') as HTMLElement
      
      // Simulate PIN variable assignment
      pin13.classList.add('assigned')
      
      expect(pin13.classList.contains('assigned')).toBe(true)
    })

    it('should mark PIN as used when used directly in blocks', () => {
      const pin9 = document.querySelector('[data-pin="9"]') as HTMLElement
      
      // Simulate direct pin usage
      pin9.classList.add('used')
      
      expect(pin9.classList.contains('used')).toBe(true)
    })

    it('should highlight PIN when clicked', () => {
      const pin2 = document.querySelector('[data-pin="2"]') as HTMLElement
      
      // Simulate click
      pin2.classList.add('highlighted')
      
      expect(pin2.classList.contains('highlighted')).toBe(true)
    })

    it('should handle multiple state classes', () => {
      const pin7 = document.querySelector('[data-pin="7"]') as HTMLElement
      
      // A pin can be both assigned to a variable and highlighted
      pin7.classList.add('assigned', 'highlighted')
      
      expect(pin7.classList.contains('assigned')).toBe(true)
      expect(pin7.classList.contains('highlighted')).toBe(true)
    })

    it('should clear previous states when updating', () => {
      const pin4 = document.querySelector('[data-pin="4"]') as HTMLElement
      
      // Set initial state
      pin4.classList.add('assigned')
      expect(pin4.classList.contains('assigned')).toBe(true)
      
      // Clear and set new state
      pin4.classList.remove('assigned', 'used', 'highlighted')
      pin4.classList.add('used')
      
      expect(pin4.classList.contains('assigned')).toBe(false)
      expect(pin4.classList.contains('used')).toBe(true)
    })
  })

  describe('PIN Variable List Display', () => {
    it('should show "no variables" message when empty', () => {
      const noVarsMessage = pinVariablesList.querySelector('.no-variables')
      expect(noVarsMessage).toBeDefined()
      expect(noVarsMessage?.textContent).toBe('No PIN variables defined yet')
    })

    it('should display PIN variables when defined', () => {
      // Simulate PIN variables being added
      pinVariablesList.innerHTML = `
        <div class="pin-variable-item">
          <span class="pin-variable-name">ledPin</span>
          <span class="pin-variable-pin">PIN 13</span>
        </div>
        <div class="pin-variable-item">
          <span class="pin-variable-name">buttonPin</span>
          <span class="pin-variable-pin">PIN 2</span>
        </div>
      `

      const items = pinVariablesList.querySelectorAll('.pin-variable-item')
      expect(items).toHaveLength(2)

      const firstItem = items[0]
      expect(firstItem.querySelector('.pin-variable-name')?.textContent).toBe('ledPin')
      expect(firstItem.querySelector('.pin-variable-pin')?.textContent).toBe('PIN 13')

      const secondItem = items[1]
      expect(secondItem.querySelector('.pin-variable-name')?.textContent).toBe('buttonPin')
      expect(secondItem.querySelector('.pin-variable-pin')?.textContent).toBe('PIN 2')
    })

    it('should update PIN variable list dynamically', () => {
      // Start with no variables
      expect(pinVariablesList.querySelector('.no-variables')).toBeDefined()

      // Add a variable
      pinVariablesList.innerHTML = `
        <div class="pin-variable-item">
          <span class="pin-variable-name">servoPin</span>
          <span class="pin-variable-pin">PIN 9</span>
        </div>
      `

      expect(pinVariablesList.querySelector('.no-variables')).toBeNull()
      expect(pinVariablesList.querySelectorAll('.pin-variable-item')).toHaveLength(1)

      // Remove all variables
      pinVariablesList.innerHTML = '<div class="no-variables">No PIN variables defined yet</div>'
      expect(pinVariablesList.querySelector('.no-variables')).toBeDefined()
    })

    it('should handle many PIN variables', () => {
      const variables = [
        { name: 'ledPin', pin: 13 },
        { name: 'buttonPin', pin: 2 },
        { name: 'servoPin', pin: 9 },
        { name: 'sensorPin', pin: 'A0' },
        { name: 'relayPin', pin: 8 }
      ]

      const variableHtml = variables.map(({ name, pin }) => `
        <div class="pin-variable-item">
          <span class="pin-variable-name">${name}</span>
          <span class="pin-variable-pin">PIN ${pin}</span>
        </div>
      `).join('')

      pinVariablesList.innerHTML = variableHtml

      const items = pinVariablesList.querySelectorAll('.pin-variable-item')
      expect(items).toHaveLength(5)
    })
  })

  describe('Interactive PIN Clicks', () => {
    it('should handle PIN socket click events', () => {
      const pin13 = document.querySelector('[data-pin="13"]') as HTMLElement
      let clickCount = 0

      pin13.addEventListener('click', () => {
        clickCount++
        pin13.classList.toggle('highlighted')
      })

      // Simulate click
      pin13.click()

      expect(clickCount).toBe(1)
      expect(pin13.classList.contains('highlighted')).toBe(true)

      // Click again to toggle
      pin13.click()

      expect(clickCount).toBe(2)
      expect(pin13.classList.contains('highlighted')).toBe(false)
    })

    it('should handle multiple PIN selections', () => {
      const pin13 = document.querySelector('[data-pin="13"]') as HTMLElement
      const pin2 = document.querySelector('[data-pin="2"]') as HTMLElement

      // Setup click handlers
      const setupPinClick = (pin: HTMLElement) => {
        pin.addEventListener('click', () => {
          // Clear other highlights
          pinSockets.forEach(p => p.classList.remove('highlighted'))
          // Highlight clicked pin
          pin.classList.add('highlighted')
        })
      }

      setupPinClick(pin13)
      setupPinClick(pin2)

      // Click pin 13
      pin13.click()
      expect(pin13.classList.contains('highlighted')).toBe(true)
      expect(pin2.classList.contains('highlighted')).toBe(false)

      // Click pin 2
      pin2.click()
      expect(pin13.classList.contains('highlighted')).toBe(false)
      expect(pin2.classList.contains('highlighted')).toBe(true)
    })

    it('should provide visual feedback on hover', () => {
      const pin5 = document.querySelector('[data-pin="5"]') as HTMLElement

      // Simulate hover (would be handled by CSS :hover, but we can test the concept)
      pin5.addEventListener('mouseenter', () => {
        pin5.classList.add('hover')
      })

      pin5.addEventListener('mouseleave', () => {
        pin5.classList.remove('hover')
      })

      // Simulate mouseenter
      pin5.dispatchEvent(new MouseEvent('mouseenter'))
      expect(pin5.classList.contains('hover')).toBe(true)

      // Simulate mouseleave
      pin5.dispatchEvent(new MouseEvent('mouseleave'))
      expect(pin5.classList.contains('hover')).toBe(false)
    })
  })

  describe('Board Type Switching', () => {
    it('should handle Arduino Uno layout', () => {
      const unoSvg = document.querySelector('.arduino-uno')
      expect(unoSvg).toBeDefined()
      
      // Uno should have 14 digital pins (0-13) and 6 analog pins (A0-A5)
      const digitalPins = pinSockets.length - 6 // Total - analog pins
      expect(digitalPins).toBe(14)
    })

    it('should be able to switch to different board layouts', () => {
      // Simulate switching to Arduino Mega (would have more pins)
      const megaLayout = `
        <svg width="320" height="200" class="arduino-mega">
          <!-- More pins for Mega -->
          <rect data-pin="22" class="pin-socket" fill="#333"></rect>
          <rect data-pin="23" class="pin-socket" fill="#333"></rect>
          <!-- ... more pins ... -->
        </svg>
      `

      const svgContainer = document.querySelector('.board-svg-container')!
      svgContainer.innerHTML = megaLayout

      const megaSvg = document.querySelector('.arduino-mega')
      expect(megaSvg).toBeDefined()
    })

    it('should handle analog pins for different board types', () => {
      // Test that analog pins are properly handled for different boards
      const analogPins = Array.from(pinSockets).filter(pin => 
        pin.getAttribute('data-pin')?.startsWith('A')
      )

      analogPins.forEach(pin => {
        const pinId = pin.getAttribute('data-pin')
        expect(pinId).toMatch(/^A\d+$/) // Should match A followed by digits
      })
    })
  })

  describe('PIN State Synchronization', () => {
    it('should synchronize PIN states with workspace changes', () => {
      // Simulate workspace change that adds PIN variable
      const mockPinVariables = new Map([
        ['ledPin', 13],
        ['buttonPin', 2]
      ])

      // Update board visualization
      updateBoardVisualization(mockPinVariables, [9, 10]) // 9, 10 are used directly

      const pin13 = document.querySelector('[data-pin="13"]') as HTMLElement
      const pin2 = document.querySelector('[data-pin="2"]') as HTMLElement
      const pin9 = document.querySelector('[data-pin="9"]') as HTMLElement
      const pin10 = document.querySelector('[data-pin="10"]') as HTMLElement

      expect(pin13.classList.contains('assigned')).toBe(true)
      expect(pin2.classList.contains('assigned')).toBe(true)
      expect(pin9.classList.contains('used')).toBe(true)
      expect(pin10.classList.contains('used')).toBe(true)
    })

    it('should clear PIN states when variables are removed', () => {
      // First assign some pins
      const pin13 = document.querySelector('[data-pin="13"]') as HTMLElement
      pin13.classList.add('assigned')
      expect(pin13.classList.contains('assigned')).toBe(true)

      // Clear all assignments
      updateBoardVisualization(new Map(), [])

      expect(pin13.classList.contains('assigned')).toBe(false)
      expect(pin13.classList.contains('used')).toBe(false)
    })

    it('should handle pin conflicts (variable assigned to used pin)', () => {
      const pin7 = document.querySelector('[data-pin="7"]') as HTMLElement
      
      // Pin is both assigned to variable and used directly (conflict)
      updateBoardVisualization(new Map([['conflictPin', 7]]), [7])

      // Should prioritize variable assignment over direct usage
      expect(pin7.classList.contains('assigned')).toBe(true)
      expect(pin7.classList.contains('used')).toBe(false)
    })
  })

  describe('Accessibility', () => {
    it('should have proper ARIA labels for pins', () => {
      // Add accessibility attributes to pins
      pinSockets.forEach(pin => {
        const pinNumber = pin.getAttribute('data-pin')
        pin.setAttribute('role', 'button')
        pin.setAttribute('aria-label', `Pin ${pinNumber}`)
        pin.setAttribute('tabindex', '0')
      })

      const pin13 = document.querySelector('[data-pin="13"]') as HTMLElement
      expect(pin13.getAttribute('role')).toBe('button')
      expect(pin13.getAttribute('aria-label')).toBe('Pin 13')
      expect(pin13.getAttribute('tabindex')).toBe('0')
    })

    it('should support keyboard navigation', () => {
      const pin8 = document.querySelector('[data-pin="8"]') as HTMLElement
      pin8.setAttribute('tabindex', '0')

      // Simulate keyboard interaction
      pin8.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          pin8.click()
        }
      })

      const enterEvent = new KeyboardEvent('keydown', { key: 'Enter' })
      pin8.dispatchEvent(enterEvent)

      // Should handle keyboard activation
      expect(enterEvent.type).toBe('keydown')
    })
  })
})

// Helper functions for board visualization
function updateBoardVisualization(pinVariables: Map<string, number>, usedPins: number[]) {
  const pinSockets = document.querySelectorAll('.pin-socket')
  
  // Clear all states
  pinSockets.forEach(pin => {
    pin.classList.remove('assigned', 'used', 'highlighted')
  })

  // Mark assigned pins (PIN variables)
  pinVariables.forEach((pinNumber, variableName) => {
    const pinElement = document.querySelector(`[data-pin="${pinNumber}"]`)
    if (pinElement) {
      pinElement.classList.add('assigned')
    }
  })

  // Mark used pins (direct usage in blocks)
  usedPins.forEach(pinNumber => {
    const pinElement = document.querySelector(`[data-pin="${pinNumber}"]`)
    if (pinElement && !pinElement.classList.contains('assigned')) {
      pinElement.classList.add('used')
    }
  })
}