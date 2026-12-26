// The models and pictures of the second edition. They load once, the first
// time something needs them.
import { loadModels, modelsReady } from "./mesh.js";
import { loadPictures, picturesReady } from "./pictures.js";
export const propsReady = () => modelsReady() && picturesReady();
export const loadProps = () => Promise.all([loadModels(), loadPictures()]);
// Before anything is drawn for good: exports, share pictures, thumbnails.
export const propsFor = (state) =>
  state.record?.on && state.record.v === 2 && !propsReady()
    ? loadProps()
    : Promise.resolve();
