import { GARAGE_PATH } from './cars';

/** Paths of the models pages, apart from models.ts so linking to them doesn't pull in the model list. */
export const MODELS_PATH = `${GARAGE_PATH}/models`;
export const modelPath = (id: string) => `${MODELS_PATH}/${id}`;
