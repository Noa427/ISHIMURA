/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                ishimura: {
                    black: "#000000",
                    cyan: "#00f3ff", // Holo-display
                    green: "#00ff9f", // Medical
                    amber: "#ff9d00", // Dead Space 1 Industrial Orange/Amber
                    red: "#ff003c", // Danger
                    gray: "#9ca3af", // Lighter industrial gray for visibility
                    metal: "#2d2d2d", // Metallic surface
                }
            },
            fontFamily: {
                mono: ['"Fira Code"', 'monospace'],
            },
            boxShadow: {
                'neon-green': '0 0 10px #00ff9f, 0 0 20px #00ff9f',
                'neon-amber': '0 0 10px #ff9d00, 0 0 20px #ff9d00',
                'neon-red': '0 0 10px #ff003c, 0 0 20px #ff003c',
                'neon-cyan': '0 0 10px #00f3ff, 0 0 20px #00f3ff',
                'industrial': 'inset 0 0 15px rgba(0,0,0,0.8), 2px 2px 5px rgba(0,0,0,0.5)',
            },
            animation: {
                'flicker': 'flicker 0.15s infinite',
                'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
                'scanline': 'scanline 10s linear infinite',
            },
            keyframes: {
                flicker: {
                    '0%, 100%': { opacity: 1 },
                    '50%': { opacity: 0.8 },
                },
                scanline: {
                    '0%': { transform: 'translateY(-100%)' },
                    '100%': { transform: 'translateY(100%)' },
                }
            }
        },
    },
    plugins: [],
}
