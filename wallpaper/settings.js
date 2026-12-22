// Local settings for Chara Live and browser previews.
// Wallpaper Engine also exposes controls in its properties panel.
window.CHARA = {
  gaze: 90,              // Eye movement, 0–100
  parallax: 70,          // Camera movement, 0–100
  embers: 78,            // Spark density, 0–100
  light: 76,             // Glow intensity, 0–100
  character: 'chara',    // Starting character (chara, demons or storyfell)
  expression: 'natural', // Chara's eyes (natural or eclipse)
  demonshadow: true,     // Start Facing Demons with Shadow on
  blackrose: false,      // Start StoryFell with Black Rose off
  swapStory: false,      // Let Chara switch to StoryFell and back on click
  forms: null,           // Optional pair of custom portraits (see GUIDE.txt)
  interact: true,        // Enable clicks to switch characters or transformations
  fps: 30                // Local frame rate limit, 10–120
};
