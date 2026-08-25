/**
 * Обертка для Яндекс.Карт с поддержкой меток ПВЗ и гео-поиска.
 */

import type { DeliveryPoint } from '@ozon-tilda/sdk';

declare global {
  interface Window {
    ymaps?: any;
  }
}

export class YandexMapView {
  private containerId: string;
  private mapInstance: any = null;
  private clusterer: any = null;
  private onSelectPointCb: (point: DeliveryPoint) => void;

  constructor(containerId: string, onSelectPoint: (point: DeliveryPoint) => void) {
    this.containerId = containerId;
    this.onSelectPointCb = onSelectPoint;
  }

  public async init(apiKey?: string, defaultCenter = [55.751244, 37.618423]): Promise<void> {
    if (typeof window === 'undefined') return;

    if (!window.ymaps) {
      await this.loadYandexMapsScript(apiKey);
    }

    await new Promise<void>((resolve) => {
      try {
        window.ymaps.ready(() => {
          const container = document.getElementById(this.containerId);
          if (!container || typeof window.ymaps?.Map !== 'function') {
            resolve();
            return;
          }

          try {
            this.mapInstance = new window.ymaps.Map(this.containerId, {
              center: defaultCenter,
              zoom: 11,
              controls: ['zoomControl', 'geolocationControl'],
            });

            this.clusterer = new window.ymaps.Clusterer({
              preset: 'islands#invertedBlueClusterIcons',
              groupByCoordinates: false,
              clusterDisableClickZoom: false,
              clusterHideIconOnBalloonOpen: false,
            });

            this.mapInstance.geoObjects.add(this.clusterer);
          } catch (e) {
            console.warn('Ошибка создания инстанса ymaps.Map:', e);
          }
          resolve();
        });
      } catch (err) {
        console.warn('Ошибка вызова ymaps.ready:', err);
        resolve();
      }
    });
  }

  private loadYandexMapsScript(apiKey?: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const existing = document.querySelector('script[src*="api-maps.yandex.ru"]');
      if (existing) {
        resolve();
        return;
      }

      const script = document.createElement('script');
      const keyParam = apiKey ? `&apikey=${apiKey}` : '';
      script.src = `https://api-maps.yandex.ru/2.1/?lang=ru_RU${keyParam}`;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Не удалось загрузить Яндекс Карты'));
      document.head.appendChild(script);
    });
  }

  public renderPoints(points: DeliveryPoint[]): void {
    if (!this.mapInstance || !this.clusterer || !window.ymaps) {
      return;
    }

    this.clusterer.removeAll();
    const placemarks = points.map((p) => {
      const placemark = new window.ymaps.Placemark(
        [p.lat, p.lng],
        {
          balloonContentHeader: `<strong>${p.name}</strong>`,
          balloonContentBody: `
            <div>${p.address}</div>
            <div style="margin-top: 4px; font-size: 12px; color: #666;">Часы: ${p.workingHours}</div>
            <div style="margin-top: 8px;">
              <button id="ozon-btn-${p.id}" style="background: #005BFF; color: #fff; border: none; padding: 6px 12px; border-radius: 4px; cursor: pointer;">
                Выбрать этот пункт
              </button>
            </div>
          `,
          hintContent: p.address,
        },
        {
          preset: p.type === 'postamat' ? 'islands#orangeDotIcon' : 'islands#blueDotIcon',
        }
      );

      placemark.events.add('balloonopen', () => {
        setTimeout(() => {
          const btn = document.getElementById(`ozon-btn-${p.id}`);
          if (btn) {
            btn.onclick = () => {
              this.onSelectPointCb(p);
              this.mapInstance.balloon.close();
            };
          }
        }, 50);
      });

      return placemark;
    });

    this.clusterer.add(placemarks);

    if (points.length > 0 && points[0]?.lat && points[0]?.lng) {
      this.mapInstance.setCenter([points[0].lat, points[0].lng], 11);
    }
  }

  public setCenter(lat: number, lng: number, zoom = 14): void {
    if (this.mapInstance) {
      this.mapInstance.setCenter([lat, lng], zoom, { duration: 300 });
    }
  }

  public destroy(): void {
    if (this.mapInstance) {
      this.mapInstance.destroy();
      this.mapInstance = null;
    }
  }
}
