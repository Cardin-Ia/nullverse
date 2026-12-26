// Every world a record can carry. Import a set and add it here: the menus, the
// Auto Director, sharing and the tests pick it up by themselves.
import nightDrive from "./night-drive.js";
import cyberpunk from "./cyberpunk.js";
import tokyo from "./tokyo.js";
import snowVillage from "./snow-village.js";
import ocean from "./ocean.js";
import space from "./space-set.js";
import forest from "./forest.js";
import desert from "./desert.js";
import festival from "./festival.js";
import court from "./court.js";
import sakura from "./sakura.js";
import carnival from "./carnival.js";
import haunted from "./haunted.js";
import beach from "./beach.js";
import arcade from "./arcade.js";
import lonely from "./lonely.js";
import christmas from "./christmas.js";
import lofi from "./lofi.js";
import { more } from "./more.js";
export const list = [
  nightDrive,
  cyberpunk,
  tokyo,
  snowVillage,
  ocean,
  space,
  forest,
  desert,
  festival,
  court,
  sakura,
  carnival,
  haunted,
  beach,
  arcade,
  lonely,
  christmas,
  lofi,
  ...more,
];
// The worlds old projects choose from by themselves.
export const classic = list.filter((s) => !s.v);
export const sets = Object.fromEntries(list.map((s) => [s.name, s]));
