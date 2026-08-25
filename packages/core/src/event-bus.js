/**
 * Строго типизированный Event Bus ядра доставки.
 * @see docs/EVENTS.md
 */
export class TypedEventBus {
    listeners = new Map();
    /**
     * Подписка на событие. Возвращает функцию отписки.
     */
    on(event, receiver) {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, new Set());
        }
        const set = this.listeners.get(event);
        set.add(receiver);
        return () => {
            set.delete(receiver);
            if (set.size === 0) {
                this.listeners.delete(event);
            }
        };
    }
    /**
     * Однократная подписка на событие.
     */
    once(event, receiver) {
        const unsubscribe = this.on(event, (data) => {
            unsubscribe();
            receiver(data);
        });
        return unsubscribe;
    }
    /**
     * Эмиссия события всем подписчикам.
     */
    emit(...args) {
        const [event, data] = args;
        const receivers = this.listeners.get(event);
        if (!receivers || receivers.size === 0) {
            return;
        }
        // Клонируем Set для безопасной итерации при возможных отписках во время выполнения
        for (const receiver of Array.from(receivers)) {
            try {
                receiver(data);
            }
            catch (err) {
                console.error(`[TypedEventBus] Error in listener for event "${event}":`, err);
            }
        }
    }
    /**
     * Очистить всех подписчиков или слушателей конкретного события.
     */
    clear(event) {
        if (event) {
            this.listeners.delete(event);
        }
        else {
            this.listeners.clear();
        }
    }
}
//# sourceMappingURL=event-bus.js.map