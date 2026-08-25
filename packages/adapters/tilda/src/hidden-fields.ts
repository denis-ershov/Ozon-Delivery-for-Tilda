/**
 * Управление скрытыми полями корзины ST100 в Tilda.
 * @see docs/api-reference/tilda/cart-st100.md
 */

export interface OzonHiddenFieldsValues {
  pvzId?: string | number;
  deliveryPrice?: number;
  deliveryAddress?: string;
  checkoutId?: string;
}

export class TildaHiddenFieldsManager {
  private formElement: HTMLFormElement | null = null;

  constructor(formSelector = '.t706__cartwin form, .t-form') {
    this.formElement = document.querySelector<HTMLFormElement>(formSelector);
  }

  private getOrCreateHiddenInput(name: string): HTMLInputElement {
    let input = document.querySelector<HTMLInputElement>(`input[name="${name}"]`);
    if (!input && this.formElement) {
      input = document.createElement('input');
      input.type = 'hidden';
      input.name = name;
      input.className = 't-input ozon-auto-injected-field';
      this.formElement.appendChild(input);
    }
    return input || document.createElement('input');
  }

  /**
   * Обновление значений всех скрытых полей доставки.
   */
  public updateFields(values: OzonHiddenFieldsValues): void {
    if (values.pvzId !== undefined) {
      const el = this.getOrCreateHiddenInput('ozon_pvz_id');
      el.value = String(values.pvzId);
    }

    if (values.deliveryPrice !== undefined) {
      const el = this.getOrCreateHiddenInput('ozon_delivery_price');
      el.value = String(values.deliveryPrice);
    }

    if (values.deliveryAddress !== undefined) {
      const el = this.getOrCreateHiddenInput('ozon_delivery_address');
      el.value = values.deliveryAddress;
    }

    if (values.checkoutId !== undefined) {
      const el = this.getOrCreateHiddenInput('ozon_checkout_id');
      el.value = values.checkoutId;
    }
  }

  /**
   * Сброс значений скрытых полей.
   */
  public clearFields(): void {
    this.updateFields({
      pvzId: '',
      deliveryPrice: 0,
      deliveryAddress: '',
      checkoutId: '',
    });
  }
}
