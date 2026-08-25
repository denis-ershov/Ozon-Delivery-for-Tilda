/**
 * Кнопка-триггер вызова окна выбора ПВЗ, монтируемая в корзину Tilda.
 */

import type { SelectedPvzPoint } from '@ozon-tilda/core';

export interface TildaTriggerButtonOptions {
  containerSelector?: string;
  onClick: () => void;
}

export class TildaTriggerButton {
  private element: HTMLElement | null = null;
  private options: TildaTriggerButtonOptions;

  constructor(options: TildaTriggerButtonOptions) {
    this.options = options;
  }

  public mount(): HTMLElement {
    const btn = document.createElement('div');
    btn.className = 'ozon-tilda-btn';
    btn.setAttribute('role', 'button');
    btn.setAttribute('tabindex', '0');
    btn.innerHTML = `
      <div style="display: flex; align-items: center; gap: 8px;">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="10" fill="#005BFF"/>
          <path d="M12 7V12L15 15" stroke="white" stroke-width="2" stroke-linecap="round"/>
        </svg>
        <span class="ozon-btn-text">Выбрать пункт выдачи Ozon на карте</span>
      </div>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6B7280" stroke-width="2">
        <path d="M9 18l6-6-6-6"/>
      </svg>
    `;

    btn.addEventListener('click', () => this.options.onClick());
    btn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.options.onClick();
      }
    });

    this.element = btn;
    return btn;
  }

  public setSelectedPvz(pvz: SelectedPvzPoint | null): void {
    if (!this.element) return;

    if (pvz) {
      this.element.classList.add('ozon-tilda-btn__selected');
      const textEl = this.element.querySelector('.ozon-btn-text');
      if (textEl) {
        textEl.innerHTML = `<strong>ПВЗ Ozon:</strong> ${pvz.address}`;
      }
    } else {
      this.element.classList.remove('ozon-tilda-btn__selected');
      const textEl = this.element.querySelector('.ozon-btn-text');
      if (textEl) {
        textEl.textContent = 'Выбрать пункт выдачи Ozon на карте';
      }
    }
  }

  public destroy(): void {
    this.element?.remove();
    this.element = null;
  }
}
