import { defineConfig, createLogger } from 'vite'
import react from '@vitejs/plugin-react'

// 1. Create a custom Vite logger
const customLogger = createLogger()
const originalInfo = customLogger.info

// 2. Intercept the terminal messages
customLogger.info = (msg, options) => {
  // If the message contains "Network:", silently drop it
  if (msg.includes('Network:')) return 
  
  // Otherwise, print the log normally
  originalInfo(msg, options)
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  customLogger: customLogger,
})
