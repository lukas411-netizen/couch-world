#!/bin/bash
cd /home/user/story/gen
P="Image 1 is only the STYLE reference: a glossy vivid vinyl toy with chunky rounded shapes on a plain light grey background. Make ONE new toy playset piece in exactly the same glossy vinyl toy finish and chunky rounded style, vivid cheerful colours, no ink outlines, on the same plain light grey background, seen from a three-quarter front view slightly from above, the whole object in frame with space around it, no people, no text or letters anywhere, no floor shadow clutter. Do NOT include the man from the reference or any part of him. The object:"
p() { [ -f p-$1.png ] || AR=1:1 python3 nb.py p-$1.png "$P $2" dad-tpose.jpg > /dev/null 2>&1 & }
p deer "a cartoon DEER that is half turned into a MOTH: big soft fuzzy cream-and-orange moth wings on its back, two feathery moth antennae instead of antlers, huge round shiny black bug eyes, tan fur with white spots, a fluffy white chest ruff, six thin legs, cute but a little unsettling, standing still."
p coon "a chubby cartoon RACCOON that is half turned into a BEETLE: two long curly antennae on its head, big round shiny eyes in its black bandit mask, a glossy dark green beetle shell on its back, striped tail, sitting upright and hugging a shiny silver hubcap, a bit of glowing green drool on its chin."
p pump "one retro 1960s GAS PUMP: tall rounded cherry red and cream body, a round white glowing globe on top, a rolling number dial window, a black hose and silver nozzle hanging on its side, standing on a small concrete island."
p tanker "a chunky toy TANKER TRUCK seen from the side: stubby white cab with round headlights and a chrome grille, a fat shiny silver round tank on the back with one big teal water-drop logo, a small orange drip leaking from a tap at the back, black rubber wheels."
p counter "a small gas station SHOP COUNTER: a wooden and teal checkout counter with an old-fashioned chunky cash register, a little rack of lottery scratch tickets, a jar of jerky sticks and a small radio on top."
wait
p slush "a SLUSHIE MACHINE on a small cabinet: two clear rounded tanks on top, one full of bright glowing lime green slush and one of cherry red slush, a stack of paper cups on the side, chrome taps."
p capsule "a CAPSULE TOY vending machine: a red metal box on a chrome stand with a big clear globe full of colourful plastic capsules, a coin slot and a round crank handle on the front."
p ice "an outdoor ICE CHEST freezer: a wide white box with a sloping bright blue lid, frosty corners, a simple picture of a happy penguin and snowflakes on the front."
p dumpster "a dark green metal DUMPSTER with its black lid propped half open, two tied garbage bags and a pizza box poking out of the top, on small wheels."
p picnic "a wooden PICNIC TABLE with attached bench seats, with a metal lunchbox, a thermos and a half eaten sandwich on top."
wait
p payphone "an old PAYPHONE on a metal post: a rounded bright blue hood, a silver phone box with a number pad, a black handset on a coiled cord, a coin return slot."
p shelf "a low SHOP SHELF rack full of snacks: colourful chip bags, candy bars, soup cans and soda bottles stacked on three shelves, wood and cream frame."
p sign "a tall retro GAS STATION ROADSIDE SIGN: a round white disc with a big red water-drop flame logo on top of a thick teal pole, a red arrow shape with a row of round light bulbs along it."
wait; ls -la p-deer.png p-coon.png p-pump.png p-tanker.png p-counter.png p-slush.png p-capsule.png p-ice.png p-dumpster.png p-picnic.png p-payphone.png p-shelf.png p-sign.png
