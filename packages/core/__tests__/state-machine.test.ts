import { describe, it, expect, beforeEach } from 'vitest';
import { DeliveryStateMachine } from '../src/state-machine.js';

describe('DeliveryStateMachine (FSM)', () => {
  let fsm: DeliveryStateMachine;

  beforeEach(() => {
    fsm = new DeliveryStateMachine({
      initialCity: 'Москва',
      fixedDeliveryPrice: 350,
    });
  });

  it('должна инициализироваться в состоянии idle с дефолтным контекстом', () => {
    expect(fsm.getState()).toBe('idle');
    expect(fsm.getContext().city).toBe('Москва');
    expect(fsm.getContext().selectedPvz).toBeNull();
    expect(fsm.getContext().calculatedPrice).toBeNull();
  });

  it('при изменении корзины должна переходить в needRecalculate и сбрасывать checkout', () => {
    fsm.checkoutSuccess({ price: 350, sessionId: 'ses_123', ttlSeconds: 300 });
    expect(fsm.getContext().calculatedPrice).toBe(350);

    fsm.updateCart([{ name: 'Товар', quantity: 2, price: 1000 }]);

    expect(fsm.getState()).toBe('needRecalculate');
    expect(fsm.getContext().calculatedPrice).toBeNull();
    expect(fsm.getContext().checkoutSessionId).toBeNull();
  });

  it('при старте расчета переходит в calculating', () => {
    fsm.startCalculating();
    expect(fsm.getState()).toBe('calculating');
  });

  it('при успешном checkout переходит в ready, а если ПВЗ уже выбран — в pvzSelected', () => {
    fsm.checkoutSuccess({ price: 380, sessionId: 'ses_abc' });
    expect(fsm.getState()).toBe('ready');
    expect(fsm.getContext().calculatedPrice).toBe(380);

    fsm.selectPvz({
      id: 'pvz_1',
      address: 'Москва, Арбат 10',
      price: 380,
    });
    expect(fsm.getState()).toBe('pvzSelected');
  });

  it('при ошибке сети переходит в offline и применяет fixed price fallback', () => {
    fsm.checkoutFailed({
      code: 'NETWORK_ERROR',
      message: 'Сервис недоступен',
      isOffline: true,
    });

    expect(fsm.getState()).toBe('offline');
    expect(fsm.getContext().calculatedPrice).toBe(350);
  });

  it('корректно определяет истечение TTL сессии checkout', () => {
    fsm.checkoutSuccess({ price: 300, ttlSeconds: -10 }); // В прошлом
    expect(fsm.isCheckoutExpired()).toBe(true);
  });
});
