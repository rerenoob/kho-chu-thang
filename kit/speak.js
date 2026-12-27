// Reads words aloud with the device's own voice, and says the dogs' names right. With no words, it stops.
export function readAloud(words) { try { speechSynthesis.cancel(); if (!words) return; const u = new SpeechSynthesisUtterance(words.replace(/Alii/g, 'Ah-lee').replace(/Khaan/g, 'Khahn').replace(/Pisa/g, 'Peeza')); u.lang = 'en-US'; u.rate = .85; speechSynthesis.speak(u) } catch {} }
