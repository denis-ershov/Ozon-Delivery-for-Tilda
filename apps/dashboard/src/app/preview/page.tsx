'use client';

import React, { useState, useEffect, useRef } from 'react';

// Декларация глобального ymaps
declare global {
  interface Window {
    ymaps?: any;
  }
}

// 1. Моковые данные ПВЗ Ozon и Постаматов по городам РФ
interface PvzPoint {
  id: string;
  name: string;
  type: 'pvz' | 'postamat';
  address: string;
  city: string;
  lat: number;
  lng: number;
  workingHours: string;
  minDays: number;
  maxDays: number;
  price: number;
  metro?: string;
  isFittingRoom?: boolean;
}

const CITIES: Record<string, [number, number]> = {
  'Москва': [55.7558, 37.6173],
  'Санкт-Петербург': [59.9343, 30.3351],
  'Екатеринбург': [56.8389, 60.6057],
  'Казань': [55.7887, 49.1221],
  'Новосибирск': [55.0084, 82.9357],
};

const MOCK_POINTS: PvzPoint[] = [
  // Москва
  {
    id: 'ozon_msk_01',
    name: 'Ozon ПВЗ «Тверская»',
    type: 'pvz',
    city: 'Москва',
    address: 'ул. Тверская, д. 12, стр. 2',
    metro: 'Тверская (150 м)',
    lat: 55.7635,
    lng: 37.6063,
    workingHours: '09:00 - 21:00 (Ежедневно)',
    minDays: 1,
    maxDays: 2,
    price: 199,
    isFittingRoom: true,
  },
  {
    id: 'ozon_msk_02',
    name: 'Ozon Box «ТЦ Охотный Ряд»',
    type: 'postamat',
    city: 'Москва',
    address: 'Манежная пл., д. 1, стр. 2 (этаж -1)',
    metro: 'Охотный Ряд (50 м)',
    lat: 55.7558,
    lng: 37.6156,
    workingHours: '10:00 - 22:00',
    minDays: 1,
    maxDays: 1,
    price: 149,
    isFittingRoom: false,
  },
  {
    id: 'ozon_msk_03',
    name: 'Ozon ПВЗ «Арбат»',
    type: 'pvz',
    city: 'Москва',
    address: 'ул. Новый Арбат, д. 15',
    metro: 'Арбатская (350 м)',
    lat: 55.7523,
    lng: 37.5912,
    workingHours: '09:00 - 21:00',
    minDays: 1,
    maxDays: 2,
    price: 199,
    isFittingRoom: true,
  },
  {
    id: 'ozon_msk_04',
    name: 'Ozon Box «Таганский Пассаж»',
    type: 'postamat',
    city: 'Москва',
    address: 'ул. Таганская, д. 3',
    metro: 'Марксистская',
    lat: 55.7412,
    lng: 37.6548,
    workingHours: '10:00 - 22:00',
    minDays: 1,
    maxDays: 2,
    price: 149,
    isFittingRoom: false,
  },
  {
    id: 'ozon_msk_05',
    name: 'Ozon ПВЗ «Пресня Сити»',
    type: 'pvz',
    city: 'Москва',
    address: 'Ходынская ул., д. 2',
    metro: 'Улица 1905 года',
    lat: 55.7692,
    lng: 37.5612,
    workingHours: '08:00 - 22:00',
    minDays: 1,
    maxDays: 2,
    price: 199,
    isFittingRoom: true,
  },

  // Санкт-Петербург
  {
    id: 'ozon_spb_01',
    name: 'Ozon ПВЗ «Невский 28» (Дом Книги)',
    type: 'pvz',
    city: 'Санкт-Петербург',
    address: 'Невский пр-т, д. 28',
    metro: 'Невский проспект (100 м)',
    lat: 59.9358,
    lng: 30.3259,
    workingHours: '09:00 - 21:00 (Ежедневно)',
    minDays: 2,
    maxDays: 3,
    price: 249,
    isFittingRoom: true,
  },
  {
    id: 'ozon_spb_02',
    name: 'Ozon Box «ТРЦ Галерея»',
    type: 'postamat',
    city: 'Санкт-Петербург',
    address: 'Лиговский пр-т, д. 30А',
    metro: 'Площадь Восстания',
    lat: 59.9276,
    lng: 30.3598,
    workingHours: '10:00 - 23:00',
    minDays: 2,
    maxDays: 3,
    price: 189,
    isFittingRoom: false,
  },
  {
    id: 'ozon_spb_03',
    name: 'Ozon ПВЗ «Сенная»',
    type: 'pvz',
    city: 'Санкт-Петербург',
    address: 'ул. Садовая, д. 38',
    metro: 'Сенная площадь',
    lat: 59.9272,
    lng: 30.3184,
    workingHours: '09:00 - 21:00',
    minDays: 2,
    maxDays: 3,
    price: 249,
    isFittingRoom: true,
  },

  // Екатеринбург
  {
    id: 'ozon_ekb_01',
    name: 'Ozon ПВЗ «Гринвич»',
    type: 'pvz',
    city: 'Екатеринбург',
    address: 'ул. 8 Марта, д. 46',
    metro: 'Геологическая',
    lat: 56.8288,
    lng: 60.5989,
    workingHours: '10:00 - 22:00',
    minDays: 3,
    maxDays: 4,
    price: 299,
    isFittingRoom: true,
  },
  {
    id: 'ozon_ekb_02',
    name: 'Ozon Box «Пассаж»',
    type: 'postamat',
    city: 'Екатеринбург',
    address: 'ул. Вайнера, д. 9',
    metro: 'Площадь 1905 года',
    lat: 56.8378,
    lng: 60.5971,
    workingHours: '10:00 - 22:00',
    minDays: 3,
    maxDays: 4,
    price: 229,
    isFittingRoom: false,
  },

  // Казань
  {
    id: 'ozon_kzn_01',
    name: 'Ozon ПВЗ «Баумана»',
    type: 'pvz',
    city: 'Казань',
    address: 'ул. Баумана, д. 29',
    metro: 'Кремлёвская',
    lat: 55.7925,
    lng: 49.1158,
    workingHours: '09:00 - 21:00',
    minDays: 2,
    maxDays: 3,
    price: 259,
    isFittingRoom: true,
  },
  {
    id: 'ozon_kzn_02',
    name: 'Ozon Box «ТРК Кольцо»',
    type: 'postamat',
    city: 'Казань',
    address: 'Петербургская ул., д. 1',
    metro: 'Площадь Тукая',
    lat: 55.7868,
    lng: 49.1245,
    workingHours: '10:00 - 22:00',
    minDays: 2,
    maxDays: 3,
    price: 199,
    isFittingRoom: false,
  },

  // Новосибирск
  {
    id: 'ozon_nsk_01',
    name: 'Ozon ПВЗ «Красный проспект»',
    type: 'pvz',
    city: 'Новосибирск',
    address: 'Красный пр-т, д. 36',
    metro: 'Площадь Ленина',
    lat: 55.0302,
    lng: 82.9204,
    workingHours: '09:00 - 21:00',
    minDays: 3,
    maxDays: 5,
    price: 349,
    isFittingRoom: true,
  },
  {
    id: 'ozon_nsk_02',
    name: 'Ozon Box «ТРЦ Аура»',
    type: 'postamat',
    city: 'Новосибирск',
    address: 'ул. Военная, д. 5',
    metro: 'Площадь Ленина',
    lat: 55.0298,
    lng: 82.9372,
    workingHours: '10:00 - 22:00',
    minDays: 3,
    maxDays: 5,
    price: 279,
    isFittingRoom: false,
  },
];

// Товары в корзине ST100
const INITIAL_CART = [
  { id: '1', name: 'Худи Ozon Tech (Размер L)', price: 3400, qty: 1, sku: 'HOOD-TECH-L' },
  { id: '2', name: 'Термокружка Ozon Delivery 450мл', price: 1800, qty: 1, sku: 'CUP-OZON-450' },
];

export default function PreviewShowcasePage() {
  const [selectedCity, setSelectedCity] = useState<string>('Москва');
  const [activeTab, setActiveTab] = useState<'all' | 'pvz' | 'postamat'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedPoint, setSelectedPoint] = useState<PvzPoint | null>(MOCK_POINTS[0] || null);
  const [focusedPoint, setFocusedPoint] = useState<PvzPoint | null>(MOCK_POINTS[0] || null);
  const [cartItems, setCartItems] = useState(INITIAL_CART);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Режим логистики Ozon
  const [logisticsMode, setLogisticsMode] = useState<'FBS' | 'FBO'>('FBS');
  const [packageWeight] = useState<number>(650);
  const [packageDimensions] = useState({ length: 24, width: 16, height: 10 });

  // Данные покупателя для эмуляции
  const [customerName, setCustomerName] = useState('Иван Петров');
  const [customerPhone, setCustomerPhone] = useState('+7 (999) 123-45-67');
  const [phoneValid, setPhoneValid] = useState(true);

  // Состояние карты
  const [isYandexReady, setIsYandexReady] = useState(false);
  const [yandexMapFailed, setYandexMapFailed] = useState(false);
  const [mobileView, setMobileView] = useState<'map' | 'list'>('map');
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const clustererRef = useRef<any>(null);

  // Скопировать в буфер
  const copyToClipboard = (text: string, fieldName: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedField(fieldName);
      setTimeout(() => setCopiedField(null), 2000);
    }
  };

  // Валидация телефона РФ
  const handlePhoneChange = (val: string) => {
    setCustomerPhone(val);
    const digits = val.replace(/\D/g, '');
    setPhoneValid(digits.length === 11 && (digits.startsWith('79') || digits.startsWith('89')));
  };

  // Расчет сумм корзины
  const itemsTotal = cartItems.reduce((acc, it) => acc + it.price * it.qty, 0);
  const freeDeliveryThreshold = 5000;
  const isFreeDelivery = itemsTotal >= freeDeliveryThreshold;
  const deliveryPrice = selectedPoint ? (isFreeDelivery ? 0 : selectedPoint.price) : 0;
  const grandTotal = itemsTotal + deliveryPrice;

  // Фильтрация точек
  const filteredPoints = MOCK_POINTS.filter((p) => {
    const matchCity = p.city === selectedCity;
    const matchTab = activeTab === 'all' || p.type === activeTab;
    const matchSearch =
      searchQuery.trim() === '' ||
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.address.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.metro && p.metro.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchCity && matchTab && matchSearch;
  });

  const currentFocus = focusedPoint || selectedPoint || filteredPoints[0] || null;

  // Безопасная загрузка Яндекс Карт 2.1
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Если ymaps уже был загружен корректно
    if (window.ymaps && typeof window.ymaps.ready === 'function') {
      try {
        window.ymaps.ready(() => {
          if (typeof window.ymaps.Map === 'function') {
            setIsYandexReady(true);
          } else {
            console.warn('Yandex Maps API загружен без конструктора Map, переход в симулятор');
            setYandexMapFailed(true);
          }
        });
        return;
      } catch (err) {
        setYandexMapFailed(true);
        return;
      }
    }

    const scriptId = 'yandex-maps-sdk-script';
    let script = document.getElementById(scriptId) as HTMLScriptElement | null;

    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      const apiKey = process.env.NEXT_PUBLIC_YANDEX_MAPS_API_KEY;
      // Если задан пользовательский ключ — используем его, иначе подключаем стандартный открытый namespace без фейковых ключей
      const keyParam = apiKey && apiKey.trim() !== '' ? `&apikey=${apiKey.trim()}` : '';
      script.src = `https://api-maps.yandex.ru/2.1/?lang=ru_RU${keyParam}`;
      script.async = true;
      script.onload = () => {
        try {
          if (window.ymaps && typeof window.ymaps.ready === 'function') {
            window.ymaps.ready(() => {
              if (typeof window.ymaps.Map === 'function') {
                setIsYandexReady(true);
              } else {
                console.warn('ymaps.Map не определен. Включен интерактивный векторный симулятор.');
                setYandexMapFailed(true);
              }
            });
          } else {
            setYandexMapFailed(true);
          }
        } catch (err) {
          console.warn('Ошибка инициализации ymaps:', err);
          setYandexMapFailed(true);
        }
      };
      script.onerror = () => {
        console.warn('Не удалось загрузить скрипт Яндекс.Карт, включен симулятор');
        setYandexMapFailed(true);
      };
      document.head.appendChild(script);
    } else {
      // Скрипт уже в DOM
      if (window.ymaps && typeof window.ymaps.ready === 'function') {
        try {
          window.ymaps.ready(() => {
            if (typeof window.ymaps.Map === 'function') {
              setIsYandexReady(true);
            } else {
              setYandexMapFailed(true);
            }
          });
        } catch {
          setYandexMapFailed(true);
        }
      }
    }
  }, []);

  // Инициализация карты Яндекс
  useEffect(() => {
    if (!isYandexReady || !mapContainerRef.current || !window.ymaps || yandexMapFailed) return;

    try {
      if (typeof window.ymaps.Map !== 'function') {
        setYandexMapFailed(true);
        return;
      }

      if (!mapInstanceRef.current) {
        const cityCenter = CITIES[selectedCity] || [55.7558, 37.6173];
        const map = new window.ymaps.Map(
          mapContainerRef.current,
          {
            center: cityCenter,
            zoom: 12,
            controls: ['zoomControl', 'geolocationControl', 'fullscreenControl'],
          },
          { searchControlProvider: 'yandex#search' }
        );

        const clusterer = new window.ymaps.Clusterer({
          preset: 'islands#invertedBlueClusterIcons',
          groupByCoordinates: false,
          clusterDisableClickZoom: false,
          clusterHideIconOnBalloonOpen: false,
          geoObjectHideIconOnBalloonOpen: false,
        });

        map.geoObjects.add(clusterer);
        mapInstanceRef.current = map;
        clustererRef.current = clusterer;
      }

      renderYandexPoints(filteredPoints);
    } catch (err) {
      console.warn('Исключение при инициализации Яндекс.Карты:', err);
      setYandexMapFailed(true);
    }
  }, [isYandexReady, selectedCity, yandexMapFailed]);

  // Адаптивное центрирование
  useEffect(() => {
    try {
      if (mapInstanceRef.current && window.ymaps && typeof mapInstanceRef.current.setCenter === 'function') {
        const coords = CITIES[selectedCity];
        if (coords) {
          mapInstanceRef.current.setCenter(coords, 12, { duration: 300 });
          mapInstanceRef.current.container?.fitToViewport();
        }
      }
    } catch (err) {
      console.warn('Ошибка центрирования карты:', err);
    }
  }, [selectedCity]);

  // Переключение мобильных вкладок с гарантированным resize
  useEffect(() => {
    if (mobileView === 'map' && mapInstanceRef.current) {
      const timer = setTimeout(() => {
        try {
          mapInstanceRef.current?.container?.fitToViewport();
        } catch {}
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [mobileView]);

  const renderYandexPoints = (points: PvzPoint[]) => {
    if (!clustererRef.current || !window.ymaps || typeof window.ymaps.Placemark !== 'function') return;

    try {
      clustererRef.current.removeAll();

      const placemarks = points.map((p) => {
        const placemark = new window.ymaps.Placemark(
          [p.lat, p.lng],
          {
            balloonContentHeader: `<div style="font-weight:bold; font-size:13px; color:#005BFF;">${p.name}</div>`,
            balloonContentBody: `
              <div style="font-size: 11px; line-height: 1.4; color: #1e293b;">
                <div><strong>Адрес:</strong> ${p.address}</div>
                ${p.metro ? `<div style="margin-top: 2px; color: #64748b;">🚇 ${p.metro}</div>` : ''}
                <div style="margin-top: 3px; color: #047857; font-weight: 500;">Режим: ${p.workingHours}</div>
                <div style="margin-top: 3px; font-weight: bold; color: #005BFF;">
                  Срок: ${p.minDays}–${p.maxDays} дн. (${p.price} ₽)
                </div>
                <div style="margin-top: 6px;">
                  <button id="ymaps-select-btn-${p.id}" style="background: #005BFF; color: #fff; font-weight: bold; border: none; padding: 5px 12px; border-radius: 6px; cursor: pointer; font-size: 11px;">
                    Выбрать этот ПВЗ
                  </button>
                </div>
              </div>
            `,
            hintContent: `${p.name} — ${p.address}`,
          },
          {
            preset: p.type === 'postamat' ? 'islands#orangeDotIcon' : 'islands#blueDotIcon',
          }
        );

        placemark.events.add('click', () => {
          setFocusedPoint(p);
        });

        placemark.events.add('balloonopen', () => {
          setFocusedPoint(p);
          setTimeout(() => {
            const btn = document.getElementById(`ymaps-select-btn-${p.id}`);
            if (btn) {
              btn.onclick = () => {
                setSelectedPoint(p);
                mapInstanceRef.current?.balloon?.close();
              };
            }
          }, 60);
        });

        return placemark;
      });

      clustererRef.current.add(placemarks);
    } catch (err) {
      console.warn('Ошибка отрисовки меток Яндекс.Карт:', err);
    }
  };

  useEffect(() => {
    if (isYandexReady && mapInstanceRef.current && !yandexMapFailed) {
      renderYandexPoints(filteredPoints);
    }
  }, [filteredPoints, isYandexReady, yandexMapFailed]);

  const handleSelectPointFromList = (point: PvzPoint) => {
    setFocusedPoint(point);
    setSelectedPoint(point);
    try {
      if (mapInstanceRef.current && typeof mapInstanceRef.current.setCenter === 'function') {
        mapInstanceRef.current.setCenter([point.lat, point.lng], 15, { duration: 300 });
      }
    } catch {}
    setMobileView('map');
  };

  return (
    <div className="w-full max-w-full min-w-0 p-3 sm:p-5 lg:p-6 space-y-3.5 sm:space-y-5 overflow-x-hidden">
      {/* 1. Хедер песочницы */}
      <div className="w-full bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3 min-w-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 text-[10px] font-black uppercase tracking-wider bg-blue-600 text-white rounded-md shadow-xs">
              Live Demo Sandbox
            </span>
            <span className="text-xs text-slate-400 font-mono hidden sm:inline">v1.10.0</span>
          </div>
          <h1 className="text-lg sm:text-2xl font-black text-slate-900 tracking-tight mt-1 truncate">
            Интерактивная песочница Ozon Доставки
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Эмуляция корзины Tilda ST100, виджета ПВЗ на Яндекс.Картах и автоматической передачи полей в Gateway
          </p>
        </div>

        {/* Выбор логистической схемы (FBS / FBO) */}
        <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded-xl border border-slate-200 self-start md:self-auto shrink-0">
          <span className="text-[11px] font-bold text-slate-500 pl-1">Схема Ozon:</span>
          <button
            onClick={() => setLogisticsMode('FBS')}
            className={`px-3 py-1 text-xs font-black rounded-lg transition ${
              logisticsMode === 'FBS'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-200'
            }`}
          >
            FBS (Со склада продавца)
          </button>
          <button
            onClick={() => setLogisticsMode('FBO')}
            className={`px-3 py-1 text-xs font-black rounded-lg transition ${
              logisticsMode === 'FBO'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-200'
            }`}
          >
            FBO (Со склада Ozon)
          </button>
        </div>
      </div>

      {/* 2. Контрольная панель: Города, Габариты и статус */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-50 p-3 sm:p-4 rounded-2xl border border-slate-200 shadow-2xs w-full min-w-0">
        
        {/* Город доставки */}
        <div className="space-y-1 min-w-0">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-700">
            Город назначения
          </span>
          <div className="w-full overflow-x-auto no-scrollbar py-0.5">
            <div className="inline-flex sm:flex sm:flex-wrap items-center gap-1.5 min-w-max sm:min-w-0">
              {Object.keys(CITIES).map((city) => (
                <button
                  key={city}
                  onClick={() => setSelectedCity(city)}
                  className={`px-2.5 py-1 text-xs font-bold rounded-lg transition min-h-[30px] whitespace-nowrap ${
                    selectedCity === city
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {city}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Данные покупателя */}
        <div className="space-y-1 min-w-0">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-700">
            Покупатель Tilda ST100
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Имя получателя"
              className="w-full px-2.5 py-1 text-xs bg-white rounded-lg border border-slate-200 font-medium text-slate-800 outline-none focus:border-blue-500"
            />
            <input
              type="tel"
              value={customerPhone}
              onChange={(e) => handlePhoneChange(e.target.value)}
              placeholder="+7 (999) 000-00-00"
              className={`w-full px-2.5 py-1 text-xs bg-white rounded-lg border font-mono font-medium outline-none ${
                phoneValid ? 'border-slate-200 text-slate-800' : 'border-rose-400 text-rose-600 bg-rose-50'
              }`}
            />
          </div>
        </div>

        {/* ВГХ и габариты */}
        <div className="space-y-1 min-w-0">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-700">
              Габариты и вес (ВГХ)
            </span>
            <span className="text-[9px] font-bold text-blue-700">Тариф Ozon API</span>
          </div>
          <div className="flex items-center justify-between bg-white px-2.5 py-1.5 rounded-xl border border-slate-200 text-[11px] font-semibold text-slate-700 min-h-[34px] gap-1 flex-wrap">
            <span className="truncate">{packageWeight} г</span>
            <span className="text-slate-300">·</span>
            <span className="truncate">{packageDimensions.length}&times;{packageDimensions.width}&times;{packageDimensions.height} см</span>
            <span className="text-slate-300">·</span>
            <span className="text-emerald-700 font-bold">до 25 кг</span>
          </div>
        </div>
      </div>

      {/* 3. Основная сетка: Корзина слева + Карта справа */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-5 items-start w-full min-w-0">
        
        {/* ЛЕВАЯ КОЛОНКА (5 колонок): Корзина ST100 + Инспектор */}
        <div className="lg:col-span-5 space-y-3.5 w-full min-w-0">
          {/* Корзина Тильды */}
          <div className="bg-white border border-slate-200 shadow-2xs rounded-2xl p-3.5 sm:p-4 space-y-3 w-full min-w-0">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-rose-400"></span>
                <span className="w-2 h-2 rounded-full bg-amber-400"></span>
                <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                <span className="text-xs font-bold text-slate-700 ml-1">Корзина ST100</span>
              </div>
              <span className="text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-full shrink-0">
                Виджет Ozon
              </span>
            </div>

            {/* Товары */}
            <div className="space-y-2">
              {cartItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 p-2.5 bg-slate-50 rounded-xl border border-slate-100 text-xs min-w-0"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-slate-800 truncate">{item.name}</p>
                    <p className="text-[10px] font-mono text-slate-400">{item.sku}</p>
                  </div>
                  <span className="font-black text-slate-900 whitespace-nowrap shrink-0">
                    {item.price.toLocaleString('ru-RU')} ₽
                  </span>
                </div>
              ))}
            </div>

            {/* Карточка выбранного ПВЗ */}
            <div className="p-3 bg-blue-50/90 rounded-xl border border-blue-200/80 space-y-1.5 min-w-0">
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1 min-w-0">
                  <svg className="w-3.5 h-3.5 text-blue-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  </svg>
                  <span className="text-xs font-black text-blue-950 truncate">
                    {selectedPoint ? selectedPoint.name : 'Выберите ПВЗ'}
                  </span>
                </div>
                <button
                  onClick={() => setMobileView('map')}
                  className="px-2 py-0.5 text-[11px] font-bold text-blue-600 bg-white rounded-md border border-blue-200 hover:bg-blue-600 hover:text-white transition shrink-0"
                >
                  На карте
                </button>
              </div>

              <p className="text-[11px] text-slate-600 font-medium truncate">
                {selectedPoint ? selectedPoint.address : 'Пункт самовывоза не выбран'}
              </p>

              <div className="flex items-center justify-between text-xs pt-1.5 border-t border-blue-200/60 font-medium">
                <span className="text-slate-500 text-[10px]">Доставка:</span>
                <span className="font-black text-blue-700 text-xs">
                  {deliveryPrice === 0 ? 'Бесплатно' : `${deliveryPrice} ₽`}
                </span>
              </div>
            </div>

            {/* Итого и кнопка */}
            <div className="p-3.5 bg-slate-900 text-white rounded-xl space-y-2.5 shadow-xs min-w-0">
              <div className="flex justify-between text-xs text-slate-400">
                <span>Товары ({cartItems.length}):</span>
                <span>{itemsTotal.toLocaleString('ru-RU')} ₽</span>
              </div>
              <div className="flex justify-between text-xs text-slate-400">
                <span>Доставка Ozon:</span>
                <span className={isFreeDelivery ? 'text-emerald-400 font-bold' : 'text-white'}>
                  {isFreeDelivery ? '0 ₽ (Акция)' : `${deliveryPrice} ₽`}
                </span>
              </div>
              <div className="flex justify-between text-sm font-black text-white pt-2 border-t border-slate-800">
                <span>К оплате:</span>
                <span className="text-blue-400">{grandTotal.toLocaleString('ru-RU')} ₽</span>
              </div>

              <button
                onClick={() =>
                  alert(
                    `[Эмуляция Tilda Submit]\nЗаказ успешно передан в Gateway:\nПВЗ: ${selectedPoint?.name}\nАдрес: ${selectedPoint?.address}\nПокупатель: ${customerName} (${customerPhone})\nИтого: ${grandTotal} ₽`
                  )
                }
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-black text-xs rounded-xl transition shadow-sm flex items-center justify-center gap-1.5 min-h-[40px]"
              >
                <span>Оформить заказ в Тильде</span>
                <span>&rarr;</span>
              </button>
            </div>
          </div>

          {/* Инспектор полей */}
          <div className="bg-slate-950 text-slate-200 border border-slate-800 rounded-2xl p-3.5 space-y-2.5 min-w-0">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                <span className="text-[11px] font-mono font-bold text-blue-400 uppercase">
                  Tilda Hidden Fields
                </span>
              </div>
              <span className="text-[9px] bg-slate-800 text-slate-400 px-1.5 py-0.2 rounded font-mono">
                Auto-Hook
              </span>
            </div>

            <div className="space-y-1.5 font-mono text-[11px]">
              {[
                { key: 'ozon_pvz_id', val: selectedPoint ? selectedPoint.id : 'null', color: 'text-amber-300' },
                { key: 'ozon_delivery_price', val: `${deliveryPrice}`, color: 'text-emerald-400' },
                { key: 'ozon_delivery_address', val: selectedPoint ? selectedPoint.address : 'null', color: 'text-blue-300' },
                { key: 'tcart.delivery', val: `${deliveryPrice} ₽`, color: 'text-purple-300' },
              ].map((item) => (
                <div
                  key={item.key}
                  onClick={() => copyToClipboard(item.val, item.key)}
                  className="p-2 rounded-lg bg-slate-900 border border-slate-800/80 flex items-center justify-between gap-1 hover:bg-slate-850 transition cursor-pointer min-w-0"
                >
                  <span className="text-slate-400 shrink-0 text-[10px]">{item.key}:</span>
                  <div className="flex items-center gap-1 overflow-hidden min-w-0">
                    <span className={`font-bold truncate text-[10px] ${item.color}`}>{item.val}</span>
                    <span className="text-[9px] text-slate-500 shrink-0">
                      {copiedField === item.key ? '✅' : '📋'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ПРАВАЯ КОЛОНКА (7 колонок): Яндекс.Карты 2.1 + Интерактивный Fallback + Список ПВЗ */}
        <div className="lg:col-span-7 w-full min-w-0">
          <div className="bg-white border border-slate-200 shadow-2xs rounded-2xl overflow-hidden flex flex-col h-[480px] sm:h-[540px] xl:h-[620px] w-full min-w-0">
            {/* Верхняя плашка карты */}
            <div className="p-3 bg-white border-b border-slate-100 flex items-center justify-between gap-1.5 min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center text-white font-black text-xs shadow-xs shrink-0">
                  О
                </div>
                <div className="min-w-0">
                  <h3 className="font-black text-slate-900 text-xs sm:text-sm truncate">
                    ПВЗ — {selectedCity}
                  </h3>
                  <p className="text-[10px] text-slate-500 truncate">
                    Найдено: <strong className="text-blue-600">{filteredPoints.length}</strong> точек
                  </p>
                </div>
              </div>

              {/* Табы Карта/Список на мобильных */}
              <div className="flex items-center gap-1 shrink-0">
                <div className="flex md:hidden bg-slate-100 p-0.5 rounded-lg text-xs font-bold text-slate-600">
                  <button
                    onClick={() => setMobileView('map')}
                    className={`px-2 py-1 rounded-md transition ${
                      mobileView === 'map' ? 'bg-white text-blue-600 shadow-xs' : ''
                    }`}
                  >
                    Карта
                  </button>
                  <button
                    onClick={() => setMobileView('list')}
                    className={`px-2 py-1 rounded-md transition ${
                      mobileView === 'list' ? 'bg-white text-blue-600 shadow-xs' : ''
                    }`}
                  >
                    Список ({filteredPoints.length})
                  </button>
                </div>

                {/* Фильтры ПВЗ/Box на десктопе */}
                <div className="hidden sm:flex bg-slate-100 p-0.5 rounded-lg text-xs font-bold text-slate-600">
                  <button
                    onClick={() => setActiveTab('all')}
                    className={`px-2.5 py-1 rounded-md transition ${activeTab === 'all' ? 'bg-white text-slate-900 shadow-xs' : ''}`}
                  >
                    Все
                  </button>
                  <button
                    onClick={() => setActiveTab('pvz')}
                    className={`px-2.5 py-1 rounded-md transition ${activeTab === 'pvz' ? 'bg-white text-blue-700 shadow-xs' : ''}`}
                  >
                    ПВЗ
                  </button>
                  <button
                    onClick={() => setActiveTab('postamat')}
                    className={`px-2.5 py-1 rounded-md transition ${activeTab === 'postamat' ? 'bg-white text-amber-800 shadow-xs' : ''}`}
                  >
                    Box
                  </button>
                </div>
              </div>
            </div>

            {/* Контейнер: Сайдбар + Карта */}
            <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden relative w-full">
              
              {/* Сайдбар со списком ПВЗ */}
              <div
                className={`w-full md:w-60 xl:w-72 border-r border-slate-100 flex flex-col h-full bg-slate-50/70 shrink-0 ${
                  mobileView === 'list' ? 'flex' : 'hidden md:flex'
                }`}
              >
                <div className="p-2 border-b border-slate-200/80 bg-white">
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Поиск по адресу, метро..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-7 pr-6 py-1.5 text-xs bg-slate-100 rounded-lg outline-none focus:bg-white focus:ring-2 focus:ring-blue-500 font-medium text-slate-800 transition"
                    />
                    <svg className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    {searchQuery && (
                      <button
                        onClick={() => setSearchQuery('')}
                        className="text-slate-400 hover:text-slate-600 absolute right-2 top-1.5 text-xs font-bold"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </div>

                {/* Скролл списка */}
                <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
                  {filteredPoints.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-400 font-medium">
                      Пункты не найдены
                    </div>
                  ) : (
                    filteredPoints.map((point) => {
                      const isFocused = currentFocus?.id === point.id;

                      return (
                        <div
                          key={point.id}
                          onClick={() => handleSelectPointFromList(point)}
                          className={`p-2.5 rounded-xl border transition-all cursor-pointer min-w-0 ${
                            isFocused
                              ? 'bg-blue-50/90 border-blue-500 shadow-xs ring-1 ring-blue-500/20'
                              : 'bg-white border-slate-200 hover:border-blue-300'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-1">
                            <span className="text-xs font-bold text-slate-900 truncate">
                              {point.name}
                            </span>
                            <span
                              className={`text-[9px] font-extrabold px-1.5 py-0.2 rounded shrink-0 ${
                                point.type === 'pvz'
                                  ? 'bg-blue-100 text-blue-800'
                                  : 'bg-amber-100 text-amber-900'
                              }`}
                            >
                              {point.type === 'pvz' ? 'ПВЗ' : 'Box'}
                            </span>
                          </div>

                          <p className="text-[11px] text-slate-600 mt-0.5 font-medium truncate">
                            {point.address}
                          </p>

                          <div className="flex items-center justify-between text-[10px] text-slate-500 mt-1.5 pt-1 border-t border-slate-100">
                            <span className="text-emerald-700 font-semibold">{point.workingHours}</span>
                            <span className="font-black text-slate-900">{point.price} ₽</span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Холст Карты (Яндекс или Векторный симулятор) */}
              <div
                className={`flex-1 relative bg-slate-100 overflow-hidden flex flex-col min-w-0 ${
                  mobileView === 'map' ? 'flex' : 'hidden md:flex'
                }`}
              >
                {/* Если Яндекс.Карты успешно инициализированы */}
                {!yandexMapFailed && (
                  <div
                    ref={mapContainerRef}
                    id="yandex-map-container"
                    className="w-full h-full min-h-[300px]"
                  />
                )}

                {/* Интерактивный Fallback / Векторная карта-симулятор */}
                {yandexMapFailed && (
                  <div className="w-full h-full relative bg-slate-900 flex flex-col items-center justify-center p-4 select-none overflow-hidden">
                    {/* Фоновая стилизованная векторная сетка карты */}
                    <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:20px_20px]" />

                    {/* Интерактивные точки на векторной схеме */}
                    <div className="absolute inset-4 sm:inset-10 border border-slate-700/60 rounded-2xl relative flex items-center justify-center">
                      <div className="absolute top-3 left-3 flex items-center gap-1.5 bg-slate-800/90 backdrop-blur px-2.5 py-1 rounded-lg border border-slate-700 text-[10px] font-bold text-slate-300">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                        Интерактивная карта ПВЗ ({selectedCity})
                      </div>

                      {/* Пины точек */}
                      <div className="relative w-full h-full flex items-center justify-center">
                        {filteredPoints.map((pt, idx) => {
                          const isSel = currentFocus?.id === pt.id;
                          // Вычисляем псевдо-координаты для красивого расположения пинов
                          const xOffsets = [-30, 25, -15, 35, -5];
                          const yOffsets = [-20, -10, 25, 20, -35];
                          const x = 50 + (xOffsets[idx % xOffsets.length] || 0);
                          const y = 50 + (yOffsets[idx % yOffsets.length] || 0);

                          return (
                            <button
                              key={pt.id}
                              onClick={() => {
                                setFocusedPoint(pt);
                                setSelectedPoint(pt);
                              }}
                              style={{ left: `${x}%`, top: `${y}%` }}
                              className={`absolute -translate-x-1/2 -translate-y-1/2 group transition-all duration-300 ${
                                isSel ? 'scale-125 z-30' : 'hover:scale-110 z-10'
                              }`}
                            >
                              <div
                                className={`px-2 py-1 rounded-full text-[10px] font-black shadow-lg flex items-center gap-1 border ${
                                  isSel
                                    ? 'bg-blue-500 text-white border-white ring-4 ring-blue-500/30'
                                    : pt.type === 'pvz'
                                    ? 'bg-blue-600 text-white border-blue-400'
                                    : 'bg-amber-500 text-white border-amber-300'
                                }`}
                              >
                                <span>{pt.type === 'pvz' ? '📦' : '📮'}</span>
                                <span className="hidden sm:inline font-sans">{pt.name.split('«')[1]?.replace('»', '') || pt.name}</span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* Плавающий инфо-балун выбранного ПВЗ */}
                {currentFocus && (
                  <div className="absolute bottom-2 left-2 right-2 bg-white/95 backdrop-blur-md p-3 rounded-2xl shadow-xl border border-slate-200 z-20 space-y-1.5 max-h-[44%] overflow-y-auto">
                    <div className="flex items-start justify-between gap-1.5 min-w-0">
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs font-black text-slate-900 truncate">
                            {currentFocus.name}
                          </span>
                          <span className="text-[9px] font-bold bg-blue-100 text-blue-700 px-1.5 py-0.2 rounded">
                            {currentFocus.minDays}–{currentFocus.maxDays} дн.
                          </span>
                        </div>

                        <p className="text-[11px] font-bold text-slate-700 truncate">
                          {currentFocus.address}
                        </p>
                      </div>

                      <div className="text-right shrink-0">
                        <p className="text-sm font-black text-blue-600">
                          {isFreeDelivery ? '0 ₽' : `${currentFocus.price} ₽`}
                        </p>
                      </div>
                    </div>

                    <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between gap-2">
                      <span className="text-[10px] text-slate-500 truncate">
                        {currentFocus.workingHours}
                      </span>

                      <button
                        onClick={() => {
                          setSelectedPoint(currentFocus);
                          alert(`Пункт выдачи «${currentFocus.name}» (${currentFocus.address}) выбран!`);
                        }}
                        className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-lg transition shadow-xs whitespace-nowrap shrink-0 min-h-[30px]"
                      >
                        Забрать здесь &rarr;
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
