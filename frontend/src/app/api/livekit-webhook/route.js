export async function POST(request) {
  const event = await request.json();
  return Response.json({ received: true, eventType: event?.event || null });
}
