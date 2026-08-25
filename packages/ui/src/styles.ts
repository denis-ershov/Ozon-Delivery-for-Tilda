/**
 * CSS стили UI Kit'а виджета Ozon Доставки.
 * Полная изоляция от глобальных стилей Tilda.
 */

export const WIDGET_STYLES = `
:host, .ozon-widget-container {
  --oz-blue: #005BFF;
  --oz-blue-hover: #0048D0;
  --oz-blue-light: #EBF2FF;
  --oz-bg: #FFFFFF;
  --oz-surface: #F8F9FA;
  --oz-border: #E5E7EB;
  --oz-text: #111827;
  --oz-text-muted: #6B7280;
  --oz-radius-lg: 16px;
  --oz-radius-md: 12px;
  --oz-radius-sm: 8px;
  --oz-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  color: var(--oz-text);
  box-sizing: border-box;
}

.ozon-theme-dark {
  --oz-bg: #1F2937;
  --oz-surface: #111827;
  --oz-border: #374151;
  --oz-text: #F9FAFB;
  --oz-text-muted: #9CA3AF;
  --oz-blue-light: #1E3A8A;
}

/* Кнопка в корзине Tilda */
.ozon-tilda-btn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 14px 18px;
  background: var(--oz-surface);
  border: 1px solid var(--oz-border);
  border-radius: var(--oz-radius-md);
  font-size: 15px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  margin-top: 10px;
}

.ozon-tilda-btn:hover {
  border-color: var(--oz-blue);
  background: var(--oz-blue-light);
}

.ozon-tilda-btn__selected {
  border-color: var(--oz-blue);
  background: var(--oz-blue-light);
}

/* Оверлей модального окна */
.ozon-modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(4px);
  z-index: 999999;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  visibility: hidden;
  transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
}

.ozon-modal-overlay.ozon-open {
  opacity: 1;
  visibility: visible;
}

/* Десктопное окно */
.ozon-modal {
  width: 90vw;
  max-width: 1100px;
  height: 85vh;
  max-height: 750px;
  background: var(--oz-bg);
  border-radius: var(--oz-radius-lg);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: var(--oz-shadow);
  transform: scale(0.96);
  transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1);
}

.ozon-open .ozon-modal {
  transform: scale(1);
}

/* Шапка модалки */
.ozon-header {
  padding: 16px 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid var(--oz-border);
}

.ozon-title {
  font-size: 18px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 10px;
}

.ozon-close-btn {
  background: none;
  border: none;
  font-size: 24px;
  color: var(--oz-text-muted);
  cursor: pointer;
  padding: 4px 8px;
  border-radius: var(--oz-radius-sm);
}

/* Тело модалки: 2 колонки (Список ПВЗ + Карта) */
.ozon-body {
  display: flex;
  flex: 1;
  overflow: hidden;
}

.ozon-sidebar {
  width: 380px;
  display: flex;
  flex-direction: column;
  border-right: 1px solid var(--oz-border);
  background: var(--oz-bg);
}

.ozon-search-box {
  padding: 14px 16px;
  border-bottom: 1px solid var(--oz-border);
}

.ozon-search-input {
  width: 100%;
  padding: 10px 14px;
  border: 1px solid var(--oz-border);
  border-radius: var(--oz-radius-sm);
  font-size: 14px;
  outline: none;
  background: var(--oz-surface);
  color: var(--oz-text);
  box-sizing: border-box;
}

.ozon-search-input:focus {
  border-color: var(--oz-blue);
}

.ozon-points-list {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}

/* Карточка ПВЗ в списке */
.ozon-pvz-card {
  padding: 14px;
  border-radius: var(--oz-radius-sm);
  border: 1px solid var(--oz-border);
  margin-bottom: 8px;
  cursor: pointer;
  transition: all 0.15s ease;
}

.ozon-pvz-card:hover {
  border-color: var(--oz-blue);
  background: var(--oz-surface);
}

.ozon-pvz-card.selected {
  border-color: var(--oz-blue);
  background: var(--oz-blue-light);
}

.ozon-pvz-address {
  font-size: 14px;
  font-weight: 500;
  margin-bottom: 4px;
}

.ozon-pvz-meta {
  font-size: 12px;
  color: var(--oz-text-muted);
  display: flex;
  justify-content: space-between;
  margin-top: 6px;
}

/* Контейнер карты */
.ozon-map-view {
  flex: 1;
  position: relative;
  background: #E5E7EB;
}

#ozon-map-canvas {
  width: 100%;
  height: 100%;
}

/* Мобильная шторка (Bottom Sheet) */
@media (max-width: 768px) {
  .ozon-modal-overlay {
    align-items: flex-end;
  }

  .ozon-modal {
    width: 100vw;
    max-width: 100vw;
    height: 92vh;
    max-height: 92vh;
    border-radius: 20px 20px 0 0;
    transform: translateY(100%);
  }

  .ozon-open .ozon-modal {
    transform: translateY(0);
  }

  .ozon-body {
    flex-direction: column-reverse;
  }

  .ozon-sidebar {
    width: 100%;
    height: 55%;
    border-right: none;
    border-top: 1px solid var(--oz-border);
  }

  .ozon-map-view {
    height: 45%;
  }

  .ozon-drag-handle {
    width: 40px;
    height: 4px;
    background: #D1D5DB;
    border-radius: 2px;
    margin: 8px auto 0;
  }
}
`;
