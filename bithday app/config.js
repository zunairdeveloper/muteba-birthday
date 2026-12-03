/**
 * Birthday Surprise App Configuration
 * -----------------------------------
 * Personalize names, passcode, captions, letter text, and photo paths here.
 *
 * Photo Auto-Detection:
 * Place up to 5 photos inside `./images/` or `./public/images/`.
 * Supported extensions: .jpg, .jpeg, .png, .webp
 * Recommended names: photo1.jpg ... photo5.jpg (or 1.jpg ... 5.jpg, img1.png, etc.)
 * If you use custom filenames, either list them in `src` below or run a local
 * server with directory listing enabled.
 */

window.BIRTHDAY_CONFIG = {
  recipientName: "Muteba",
  passcode: "1218",
  passcodeHint:
    "Hint: Your special day (MMDD) — Something special is waiting for you, Muteba",

  // Optional custom audio file (e.g. "./music/birthday.mp3").
  // Leave empty ("") to use the built-in romantic Web Audio music box melody.
  musicUrl: "",

  // Candidate folders scanned automatically for all Polaroid photos
  imageFolders: ["./images/", "./public/images/"],
  supportedExtensions: ["jpg", "jpeg", "png", "webp"],

  // 7 Polaroid cards (paired in order with the 7 detected photos)
  photos: [
    {
      id: 1,
      src: "./images/WhatsApp Image 2026-12-03 at 8.41.51 AM.jpeg",
      caption: "My favorite smile ❤️",
    },
    {
      id: 2,
      src: "./images/WhatsApp Image 2026-12-03 at 8.41.53 AM.jpeg",
      caption: "Every moment with you is magic ✨",
    },
    {
      id: 3,
      src: "./images/WhatsApp Image 2026-12-03 at 8.41.54 AM.jpeg",
      caption: "12th December — The day my world was born 🎂",
    },
    {
      id: 4,
      src: "./images/WhatsApp Image 2026-12-03 at 8.41.57 AM.jpeg",
      caption: "You make my heart happiest 🥰",
    },
    {
      id: 5,
      src: "./images/WhatsApp Image 2026-12-03 at 8.42.02 AM.jpeg",
      caption: "Forever & always, Muteba 💕",
    },
    {
      id: 6,
      src: "./images/WhatsApp Image 2026-12-03 at 8.42.05 AM.jpeg",
      caption: "You are my favorite memory 🌸",
    },
    {
      id: 7,
      src: "./images/WhatsApp Image 2026-12-03 at 8.42.12 AM.jpeg",
      caption: "Always & forever yours, meri jaan 💖",
    },
  ],

  balloonWords: ["You", "are", "so", "special"],

  bouquetMessages: [
    "Forever yours 🤍",
    "You make my world beautiful",
    "You are my sunshine ☀️",
    "Happy 12th Dec, Muteba ❤️",
    "I'm so lucky to have you 🥺",
    "You are my favorite person 💕",
  ],

  letterText: `Happy Birthday, Muteba! ❤️

12th December is my favorite day of the year, because it's the day the most special person in my life was born. From the moment you walked into my world, everything became brighter, happier, and more meaningful. Your smile is my favorite sight, and your happiness means everything to me.

Thank you for being my peace, my best friend, and my biggest blessing. May Allah bless you with endless joy, success, and every little thing your heart wishes for.

I love you more than words can ever express. Happy Birthday once again, meri jaan! 💕`,
};
