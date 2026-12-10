export function sendMessage(_message: unknown, acknowledge?: (result: { message: string }) => void) {
  if (typeof acknowledge === 'function') acknowledge({ message: 'fake event triggered' });
}
