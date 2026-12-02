# Boost Bob — how we build it

Written 2026-11-25. This is the plan I'm working to. Anything here can change if you want it to.

## The engine call: Three.js (web 3D), not Unity

Bob already exists as a 3D model built in code (three.js), and the game is one simple 3D scene.
Going that route means:

- **You can play every change in a browser link, on your phone, seconds after I make it.** No app
  install, no TestFlight wait. That's the big one — you said you want to look and react.
- The whole game is a few hundred KB. It loads instantly and runs at 60 fps on a cheap Android.
- One codebase for the title screen, the game, and the Bob workshop tool.

For the **App Store and Google Play** we wrap the same game in **Capacitor**, which puts it in a
real native app shell. That gives us a real .ipa and .aab, in-app purchases, Game Center /
Play Games achievements, and push. Big names ship this way; nobody can tell from playing it.

If we ever hit something the web can't do, the game logic ports to Unity or Godot later — but I
don't expect to need it for a jumper.

## The pipeline

| Stage | What happens |
|---|---|
| Bob's look | `bob_builder.js` (built in code) → `bob_v1.glb`, ~700 KB, rigged, 7 animations |
| Bob review | **Bob's Workshop** — spin him, try all 37 colours, check poses at phone size |
| Game code | `src/` — one TypeScript project, built with Vite |
| You review | I publish a link after each batch of changes; you open it on your phone |
| Store build | Capacitor wraps the same build → Xcode (iOS) and Android Studio (Android) |

Source lives in `/mnt/project-files/game/`. **Next decision for you: do you want a GitHub repo?**
I'd say yes before we get much bigger — it gives us history, so nothing is ever lost, and it is how
the store builds get made automatically.

## What's in the first slice (playable now)

- Title screen: Bob idling on a cloud, big shiny **BOOST BOB!** logo, Play / Skins
- Press Play: Bob crouches, fires his boots and launches into the run
- Jumping loop: candy platforms (solid, moving, crumbling cookie, spring pads), bolts to collect,
  sky that changes from day to sunset to space as you climb
- **Tap to fire the rocket boots** mid-air — one boost per jump, recharged on landing. Time it at
  the top of a jump for a **PERFECT** and bonus bolts. This is the thing Doodle Jump doesn't have.
- Gold star platforms trigger a **Super Boost**: Bob flies at the camera in slow motion
- Ten skins, emerald free, the rest bought with bolts or (later) real money
- All sound is generated live in code: music, boings, rocket hiss. No audio files.

## Still to do

Enemies/obstacles, daily missions, achievements, a proper store page, app icon, haptics tuning,
the real in-app purchase plumbing, and a long polish pass on feel.
