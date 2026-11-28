import { roofingPage } from '../render.mjs';

export async function GET(request: Request, context: { params: Promise<{ tool: string }> }) {
  const { tool } = await context.params;
  return roofingPage(request, tool);
}
