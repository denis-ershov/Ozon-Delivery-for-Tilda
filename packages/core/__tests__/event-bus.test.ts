import { describe, it, expect, vi } from 'vitest';
import { TypedEventBus } from '../src/event-bus.js';

describe('TypedEventBus', () => {
  it('должен вызывать подписчиков при emit события', () => {
    const bus = new TypedEventBus();
    const handler = vi.fn();

    bus.on('delivery:cityChanged', handler);
    bus.emit('delivery:cityChanged', { city: 'Казань' });

    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler).toHaveBeenCalledWith({ city: 'Казань' });
  });

  it('функция отписки должна прекращать вызовы', () => {
    const bus = new TypedEventBus();
    const handler = vi.fn();

    const unsubscribe = bus.on('delivery:cityChanged', handler);
    bus.emit('delivery:cityChanged', { city: 'Сочи' });
    expect(handler).toHaveBeenCalledTimes(1);

    unsubscribe();
    bus.emit('delivery:cityChanged', { city: 'Уфа' });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('once должен срабатывать только один раз', () => {
    const bus = new TypedEventBus();
    const handler = vi.fn();

    bus.once('delivery:pvzClosed', handler);
    bus.emit('delivery:pvzClosed');
    bus.emit('delivery:pvzClosed');

    expect(handler).toHaveBeenCalledTimes(1);
  });
});
