// web-push 4 не має власних типів; тут лише те, що використовує сайт.
declare module 'web-push' {
  export type PushSubscription = { endpoint: string; keys: { p256dh: string; auth: string } };
  export type Options = { TTL?: number; urgency?: 'very-low' | 'low' | 'normal' | 'high'; topic?: string; vapidDetails?: { subject: string; publicKey: string; privateKey: string } };
  export function generateVAPIDKeys(): { publicKey: string; privateKey: string };
  export function sendNotification(sub: PushSubscription, payload?: string, options?: Options): Promise<{ statusCode: number }>;
  export class WebPushError extends Error { statusCode: number; body: string }
}
