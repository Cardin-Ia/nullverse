// Every world a record can carry. Import a set and add it here: the menus, the
// Auto Director, sharing and the tests pick it up by themselves.
import nightDrive from "./night-drive.js";
export const list = [nightDrive];
export const sets = Object.fromEntries(list.map((s) => [s.name, s]));
