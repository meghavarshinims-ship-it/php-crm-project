import { Device, Call } from '@twilio/voice-sdk';

let device: Device | null = null;

export async function initTwilio(token: string): Promise<void> {
  device = new Device(token, {
    logLevel: 1,
    codecPreferences: ['opus', 'pcmu'] as any,
  });

  device.on('ready', () => console.log('✅ Twilio Device Ready'));
  device.on('error', (err) => console.error('❌ Twilio Error:', err));
}

export function startCall(toNumber: string): Call | null {
  if (!device) {
    console.error('Device not initialized');
    return null;
  }

  // "To" is passed to your TwiML app via params
  const call: any = device.connect({ params: { To: toNumber } });

  call.on('accept', () => {
    console.log('📲 Call connected');
  });

  call.on('disconnect', () => {
    console.log('📴 Call ended');
  });

  call.on('error', (err: any) => {
    console.error('Call error:', err);
  });

  return call;
}

export function hangup(): void {
  device?.disconnectAll();
}
