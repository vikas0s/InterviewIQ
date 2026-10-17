import { GoogleGenerativeAI } from '@google/generative-ai';
import env from './env.js';

const genAI = new GoogleGenerativeAI(env.GEMINI_API_KEY);

const getModel = (modelName = env.GEMINI_MODEL) => {
  return genAI.getGenerativeModel({ model: modelName });
};

export { genAI, getModel };
export default getModel;
