export const slots = ["Task", "Target", "Location", "Threat", "Twist"];
export const choices = [
  "Catch|Rescue|Escort|Photograph|Deliver|Protect|Interview|Hide|Feed|Race",
  "Chicken|Duck|Fridge|Capybara|Trolley|Pineapple|Astronaut|Ghost|Penguin|Grandma",
  "Supermarket|Wedding|Moon base|Aquarium|Freezer|Rooftop|Airport|Office|Museum|Volcano",
  "Microwave|Quiet|Dinosaur|Grandma|Shopping carts|Shark|Bees|Security guard|UFO|Giant crab",
  "Normal|Overtime|Low gravity|Tornado|Blackout|Slippery tiles|Tiny players|Reversed controls|Disco|Rising water",
].map((s) => s.split("|"));
export function contract(code) {
  if (!/^[0-9]{5}$/.test(code)) throw Error("Invalid card");
  const [a, b, c, d, e] = [...code].map(Number);
  const [task, target, place, enemy, twist] = choices.map(
    (options, i) => options[code[i]],
  );
  const score =
    (d === 1 ? 0 : d === 0 ? 1 : 2) +
    (e === 0 ? 0 : e === 1 || e === 3 ? 2 : 1) +
    Number(a > 1);
  const issue =
    a === 8 && [2, 4, 5].includes(b)
      ? "Needs a custom feeding rule"
      : b === 9 && d === 3
        ? "Needs two distinct grandmas"
        : e === 9 && c === 9
          ? "Needs a water-safe lava floor"
          : "Compatible on paper";
  return {
    title: task + " the " + target,
    place,
    enemy,
    twist,
    issue,
    level: ["Easy", "Easy", "Medium", "Hard", "Extreme", "Chaos"][score],
    prototype: a < 2 && b < 2 && !c && d < 2 && e < 2,
    icons: [
      "🐔🦆🧊🦫🛒🍍🧑👻🐧👵",
      "🏪💒🌕🐠❄🏙✈🏢🏛🌋",
      "📻🤫🦖👵🛒🦈🐝💂🛸🦀",
    ].map((s, i) => Array.from(s)[[b, c, d][i]]),
  };
}
