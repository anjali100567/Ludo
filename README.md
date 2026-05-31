# Premium Ludo Game

A fully functional, beautiful, and interactive online multiplayer Ludo game built with Vanilla JavaScript, HTML, and CSS Grid. It supports 2, 3, or 4 players and features a modern premium UI with vibrant colors and smooth piece sliding animations.

## Features
- **Classic Ludo Gameplay**: Standard rules with accurate safe zones and home stretches.
- **Premium UI**: Vibrant flat colors matching the classic board, sleek glassmorphism panels, and a responsive 15x15 CSS Grid layout.
- **Smooth Animations**: Hardware-accelerated CSS transform animations for piece movements.
- **Multiplayer Support**: Local play and a foundation for online multiplayer via Firebase Realtime Database.
- **Responsive**: Scales beautifully on different screen sizes using CSS `clamp()` functions.

## How to Play
1. Open `index.html` in your web browser.
2. Select the number of players (2-4).
3. Click **Start New Game** to play locally, or use the Room Code feature to play online (requires Firebase setup).
4. Click the central dice to roll.
5. Click your colored pieces to move them around the board. A roll of 6 is required to bring a piece out of your base.

## Technologies Used
- HTML5
- CSS3 (Variables, Grid, Flexbox, Transitions)
- Vanilla JavaScript (ES6+)
- Firebase (Realtime Database integration)

## Setup for Online Multiplayer
To enable online multiplayer, you need to add your Firebase configuration to `index.html`:
1. Create a Firebase project at [Firebase Console](https://console.firebase.google.com/).
2. Create a Realtime Database and set the read/write rules to `true` (for development).
3. Go to Project Settings, add a Web App, and copy the Firebase config object.
4. Open `index.html` and replace the placeholder configuration inside the `<script>` tag with your actual Firebase config.
