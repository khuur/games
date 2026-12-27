/**
 * Join codes: plain English words of 3 to 6 letters that survive being called across a room. They
 * are common and spelled the way they sound, and words that sound like another one (BEAR, SAIL) are
 * left out. No two are a single letter apart, so a typing slip never leads into someone else's room.
 * There can be as many rooms at a time as there are words.
 */
export const CODE_WORDS: readonly string[] = `
  alarm album alley angel ankle apple april arrow artist attic bagel baker ball bamboo banana banjo basil basket
  bird bonus book bottle brick bridge broom bubble bucket bunny burger button cabin cactus cake camel camera candle
  canyon carbon card cargo carpet casino cat cheese cherry chess circle city clock cloud clover cobra coffee coin
  comet cookie copper cotton cowboy crayon crown cube dagger daisy dance desk dinner disco doctor dog dollar door
  dragon dream drum duck eagle earth egg elbow elf engine falcon family farmer field finger fire fish flag flame
  flute forest fork fox frog galaxy garden garlic gecko ghost giant glass globe goat goblin gold grape guitar hammer
  helmet hermit hero hill hippo hockey honey hotdog hotel igloo insect iron jacket jelly jigsaw joker jungle kayak
  kettle king kite kitten kiwi koala lagoon lamp laptop laser lava leaf legend lemon letter lily lion lizard lobby
  lucky lunch magic magnet magpie mango maple marble market mask meadow mint mirror monkey moon motor mouse muffin
  music napkin needle nest ninja noodle nugget nut nutmeg nylon oak ocean olive onion opera orange orbit otter oven
  owl paddle palace panda papaya parade park parrot party pasta peach peanut pebble pencil pepper piano pickle
  picnic piglet pillow pilot pirate pizza planet polo pony potato prism puppy puzzle queen rabbit radar radio radish
  raft raven ribbon rice river robin robot rocket roof ruby rug safari salad salsa salt sandal saturn scarf school
  scout shadow shark sheep shell silk silver sled smile snail snow soap soccer sock sofa spider spiral sponge spoon
  spring squid star statue stone storm studio sugar summer sunset sushi swan table taco taxi teapot temple tennis
  tent ticket tiger toast tomato torch tower toy train travel tree troll tulip tuna tunnel turkey turnip turtle
  tuxedo uncle velvet viking violin waffle wagon wallet walnut walrus water window winter wolf yellow yeti yoga
  zebra zigzag zipper zoo
`
  .trim()
  .toUpperCase()
  .split(/\s+/)
