/**
 * Модальное окно выбора ПВЗ (Desktop + Mobile).
 */

import type { DeliveryPoint } from '@ozon-tilda/sdk';
import { YandexMapView } from '../MapView/YandexMap.js';
import { WIDGET_STYLES } from '../styles.js';

export interface PvzModalOptions {
  city: string;
  points: DeliveryPoint[];
  yandexMapsApiKey?: string;
  theme?: 'light' | 'dark' | 'auto';
  onSelect: (point: DeliveryPoint) => void;
  onClose: () => void;
}

export class PvzModal {
  private options: PvzModalOptions;
  private rootEl: HTMLElement | null = null;
  private mapView: YandexMapView | null = null;
  private filteredPoints: DeliveryPoint[] = [];
  private selectedPointId: string | number | null = null;

  constructor(options: PvzModalOptions) {
    this.options = options;
    this.filteredPoints = [...options.points];
    this.createDom();
  }

  private createDom(): void {
    if (typeof document === 'undefined') return;

    // Вставляем общие стили, если их еще нет
    if (!document.getElementById('ozon-delivery-styles')) {
      const style = document.createElement('style');
      style.id = 'ozon-delivery-styles';
      style.innerHTML = WIDGET_STYLES;
      document.head.appendChild(style);
    }

    const overlay = document.createElement('div');
    overlay.className = `ozon-modal-overlay ${this.options.theme === 'dark' ? 'ozon-theme-dark' : ''}`;
    overlay.id = 'ozon-pvz-modal-root';

    overlay.innerHTML = `
      <div class="ozon-modal" role="dialog" aria-modal="true" aria-labelledby="ozon-modal-title">
        <div class="ozon-drag-handle"></div>
        <div class="ozon-header">
          <div class="ozon-title" id="ozon-modal-title">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <rect width="24" height="24" rx="12" fill="#005BFF"/>
              <path d="M7 12L10.5 15.5L17 9" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            Пункты выдачи Ozon — ${this.options.city}
          </div>
          <button class="ozon-close-btn" aria-label="Закрыть">&times;</button>
        </div>
        <div class="ozon-body">
          <div class="ozon-sidebar">
            <div class="ozon-search-box">
              <input type="text" class="ozon-search-input" placeholder="Поиск по адресу или названию..." aria-label="Поиск по адресу">
            </div>
            <div class="ozon-points-list" id="ozon-points-container" role="listbox"></div>
          </div>
          <div class="ozon-map-view">
            <div id="ozon-map-canvas"></div>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
    this.rootEl = overlay;

    // Навешиваем события
    const closeBtn = overlay.querySelector('.ozon-close-btn');
    closeBtn?.addEventListener('click', () => this.close());

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) this.close();
    });

    const searchInput = overlay.querySelector<HTMLInputElement>('.ozon-search-input');
    searchInput?.addEventListener('input', (e) => {
      const q = (e.target as HTMLInputElement).value.toLowerCase();
      this.filteredPoints = this.options.points.filter(
        (p) => p.address.toLowerCase().includes(q) || p.name.toLowerCase().includes(q)
      );
      this.renderPointsList();
      this.mapView?.renderPoints(this.filteredPoints);
    });

    // Обработка клавиши ESC
    window.addEventListener('keydown', this.handleKeyDown);

    // Инициализация карты
    this.mapView = new YandexMapView('ozon-map-canvas', (point) => {
      this.handleSelect(point);
    });

    this.renderPointsList();
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      this.close();
    }
  };

  private renderPointsList(): void {
    const container = this.rootEl?.querySelector('#ozon-points-container');
    if (!container) return;

    if (this.filteredPoints.length === 0) {
      container.innerHTML = `
        <div style="padding: 24px; text-align: center; color: var(--oz-text-muted);">
          Пункты выдачи не найдены
        </div>
      `;
      return;
    }

    container.innerHTML = this.filteredPoints
      .map(
        (p) => `
        <div class="ozon-pvz-card ${this.selectedPointId === p.id ? 'selected' : ''}" data-pvz-id="${p.id}" role="option">
          <div class="ozon-pvz-address">${p.address}</div>
          <div class="ozon-pvz-meta">
            <span>${p.workingHours}</span>
            <span style="color: var(--oz-blue); font-weight: 500;">
              ${p.type === 'postamat' ? 'Постамат' : 'ПВЗ'}
            </span>
          </div>
        </div>
      `
      )
      .join('');

    container.querySelectorAll('.ozon-pvz-card').forEach((el) => {
      el.addEventListener('click', () => {
        const id = el.getAttribute('data-pvz-id');
        const point = this.options.points.find((p) => String(p.id) === id);
        if (point) {
          this.selectedPointId = point.id;
          this.renderPointsList();
          this.mapView?.setCenter(point.lat, point.lng);
          this.handleSelect(point);
        }
      });
    });
  }

  private handleSelect(point: DeliveryPoint): void {
    this.options.onSelect(point);
    this.close();
  }

  public async open(): Promise<void> {
    if (!this.rootEl) return;
    document.body.style.overflow = 'hidden';
    this.rootEl.classList.add('ozon-open');

    await this.mapView?.init(this.options.yandexMapsApiKey);
    this.mapView?.renderPoints(this.filteredPoints);
  }

  public close(): void {
    if (!this.rootEl) return;
    this.rootEl.classList.remove('ozon-open');
    document.body.style.overflow = '';
    window.removeEventListener('keydown', this.handleKeyDown);

    setTimeout(() => {
      this.destroy();
      this.options.onClose();
    }, 250);
  }

  public destroy(): void {
    this.mapView?.destroy();
    this.rootEl?.remove();
    this.rootEl = null;
  }
}
