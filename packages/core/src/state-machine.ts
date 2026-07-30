/** State machine доставки. @see docs/STATE_MACHINE.md */

export type DeliveryState =
  | 'idle'
  | 'needRecalculate'
  | 'calculating'
  | 'ready'
  | 'pvzSelecting'
  | 'pvzSelected'
  | 'orderReady'
  | 'submitting'
  | 'error'
  | 'offline';
