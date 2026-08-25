/**
 * Наблюдатель за состоянием корзины Tilda (window.tcart и DOM).
 * @see docs/TILDA_INTEGRATION_ARCHITECTURE.md
 */

import type { CartItem } from '@ozon-tilda/core';

export type CartChangeCallback = (items: CartItem[]) => void;
export type DeliveryMethodSelectCallback = (isOzonSelected: boolean) => void;

declare global {
  interface Window {
    tcart?: {
      products?: Array<{
        name: string;
        quantity: number;
        price: number;
        sku?: string;
        uid?: string;
        weight?: number;
      }>;
      prodamount?: number;
      total?: number;
      delivery?: {
        name?: string;
        price?: number;
      };
    };
    tcart__updateDelivery?: () => void;
    tcart__init?: () => void;
  }
}

export class TildaCartObserver {
  private cartChangeCallbacks: Set<CartChangeCallback> = new Set();
  private methodSelectCallbacks: Set<DeliveryMethodSelectCallback> = new Set();
  private mutationObserver: MutationObserver | null = null;
  private lastItemsHash = '';

  constructor() {
    this.initObserver();
  }

  private initObserver(): void {
    if (typeof window === 'undefined') {
      return;
    }

    // Проверяем корзину периодически (на случай обновления через AJAX)
    setInterval(() => {
      this.checkCartChanges();
      this.checkSelectedDeliveryMethod();
    }, 800);

    // Навешиваем MutationObserver на контейнер корзины
    const cartRoot = document.querySelector('.t706__cartwin') || document.body;
    if (cartRoot && typeof MutationObserver !== 'undefined') {
      this.mutationObserver = new MutationObserver(() => {
        this.checkCartChanges();
        this.checkSelectedDeliveryMethod();
      });

      this.mutationObserver.observe(cartRoot, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['value', 'checked', 'class'],
      });
    }
  }

  public getCartItems(): CartItem[] {
    if (typeof window === 'undefined' || !window.tcart?.products) {
      return [];
    }

    return (window.tcart.products || []).map((p) => ({
      name: p.name || 'Товар',
      quantity: Number(p.quantity) || 1,
      price: Number(p.price) || 0,
      sku: p.sku || p.uid,
      offerId: p.sku || p.uid || p.name,
      weightGrams: Number(p.weight) || 500,
    }));
  }

  private checkCartChanges(): void {
    const items = this.getCartItems();
    const currentHash = JSON.stringify(
      items.map((i) => ({ sku: i.sku, q: i.quantity, p: i.price }))
    );

    if (currentHash !== this.lastItemsHash) {
      this.lastItemsHash = currentHash;
      for (const cb of this.cartChangeCallbacks) {
        cb(items);
      }
    }
  }

  private checkSelectedDeliveryMethod(): void {
    // Ищем радио-кнопку доставки Ozon в блоке доставки ST100
    const ozonRadio = document.querySelector<HTMLInputElement>(
      'input[name="delivery"][value*="ozon" i], input[name="delivery"][value*="озон" i], input[data-delivery-ozon="true"]'
    );

    const isSelected = Boolean(ozonRadio?.checked);
    for (const cb of this.methodSelectCallbacks) {
      cb(isSelected);
    }
  }

  public onCartChange(cb: CartChangeCallback): () => void {
    this.cartChangeCallbacks.add(cb);
    return () => this.cartChangeCallbacks.delete(cb);
  }

  public onDeliveryMethodSelect(cb: DeliveryMethodSelectCallback): () => void {
    this.methodSelectCallbacks.add(cb);
    return () => this.methodSelectCallbacks.delete(cb);
  }

  /**
   * Принудительное обновление стоимости доставки в Tilda.
   */
  public updateDeliveryPriceInTcart(price: number): void {
    if (typeof window === 'undefined') {
      return;
    }

    const ozonRadio = document.querySelector<HTMLInputElement>(
      'input[name="delivery"][value*="ozon" i], input[name="delivery"][value*="озон" i]'
    );

    if (ozonRadio) {
      ozonRadio.setAttribute('data-delivery-price', String(price));
    }

    if (window.tcart && window.tcart.delivery) {
      window.tcart.delivery.price = price;
    }

    if (typeof window.tcart__updateDelivery === 'function') {
      try {
        window.tcart__updateDelivery();
      } catch (err) {
        console.warn('[TildaCartObserver] tcart__updateDelivery error:', err);
      }
    }
  }

  public destroy(): void {
    if (this.mutationObserver) {
      this.mutationObserver.disconnect();
      this.mutationObserver = null;
    }
    this.cartChangeCallbacks.clear();
    this.methodSelectCallbacks.clear();
  }
}
