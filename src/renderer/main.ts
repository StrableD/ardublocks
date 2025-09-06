import { ArduinoBlocksApp } from './ArduinoBlocksApp'

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    console.log('Initializing ArduBlocks Application...')
    
    try {
        // Create and start the main application
        new ArduinoBlocksApp()
        console.log('ArduBlocks Application initialized successfully!')
    } catch (error) {
        console.error('Failed to initialize ArduBlocks Application:', error)
        
        // Show error message to user
        const errorMessage = document.createElement('div')
        errorMessage.className = 'notification error'
        errorMessage.textContent = `Failed to start ArduBlocks: ${error instanceof Error ? error.message : 'Unknown error'}`
        document.body.appendChild(errorMessage)
        
        // Remove error message after 10 seconds
        setTimeout(() => {
            errorMessage.remove()
        }, 10000)
    }
})

// Add global error handling
window.addEventListener('error', (event) => {
    console.error('Global Error:', event.error)
})

window.addEventListener('unhandledrejection', (event) => {
    console.error('Unhandled Promise Rejection:', event.reason)
})
