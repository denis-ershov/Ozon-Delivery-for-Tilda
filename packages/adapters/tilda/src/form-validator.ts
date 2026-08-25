/**
 * Перехват валидации формы Tilda перед переходом к оплате.
 * @see docs/api-reference/tilda/javascript-hooks.md
 */

declare global {
  interface Window {
    myAfterSendedFunction?: (form: HTMLFormElement) => boolean | void;
  }
}

export class TildaFormValidator {
  private originalHook: ((form: HTMLFormElement) => boolean | void) | null = null;
  private isPvzSelectedFn: () => boolean;
  private onValidationErrorFn: () => void;

  constructor(options: {
    isPvzSelected: () => boolean;
    onValidationError: () => void;
  }) {
    this.isPvzSelectedFn = options.isPvzSelected;
    this.onValidationErrorFn = options.onValidationError;
    this.installHook();
  }

  private installHook(): void {
    if (typeof window === 'undefined') {
      return;
    }

    this.originalHook = window.myAfterSendedFunction || null;

    window.myAfterSendedFunction = (form: HTMLFormElement) => {
      // Проверяем, выбран ли способ доставки Ozon
      const ozonRadio = document.querySelector<HTMLInputElement>(
        'input[name="delivery"][value*="ozon" i], input[name="delivery"][value*="озон" i]'
      );

      if (ozonRadio?.checked) {
        if (!this.isPvzSelectedFn()) {
          this.onValidationErrorFn();
          alert('Пожалуйста, выберите пункт выдачи Ozon на карте');
          return false;
        }
      }

      if (typeof this.originalHook === 'function') {
        return this.originalHook(form);
      }
      return true;
    };
  }

  public uninstall(): void {
    if (typeof window !== 'undefined') {
      window.myAfterSendedFunction = this.originalHook || undefined;
    }
  }
}
