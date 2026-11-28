import { roofingPage } from './render.mjs';

export function GET(request: Request) {
  return roofingPage(request);
}
