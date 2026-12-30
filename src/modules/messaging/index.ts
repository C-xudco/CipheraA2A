import { LocalTransport } from './local-transport'
import type { MessageTransport } from './types'

export type { MessageTransport, TransportEnvelope, TransportHandler, TransportKind } from './types'
export { LocalTransport } from './local-transport'
export { sendEncryptedMessage } from './session'
export type { SendResult } from './session'

export function createTransport(kind: 'local' | 'relay'): MessageTransport {
  if (kind === 'local') return new LocalTransport()
  throw new Error('relay transport 尚未实现。请在 messaging/ 下新增适配器并在 runtime 注册。')
}
