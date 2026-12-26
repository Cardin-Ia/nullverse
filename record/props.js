// The solids of the second edition. They load once, the first time something
// needs them. Nothing on stage uses a flat picture.
import { loadModels, modelsReady } from "./mesh.js";
export const propsReady = modelsReady;
export const loadProps = loadModels;
// Before anything is drawn for good: exports, share pictures, thumbnails.
export const propsFor = (state) =>
  state.record?.on && state.record.v === 2 && !propsReady()
    ? loadProps()
    : Promise.resolve();
