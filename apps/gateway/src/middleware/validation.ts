/**
 * Схемы валидации входных данных (Zod).
 * @see docs/ERROR_HANDLING.md
 */

import { z } from 'zod';

export const deliveryCheckSchema = z.object({
  phone: z.string().min(5, 'Некорректный номер телефона').max(20),
});

export const deliveryPointsSchema = z.object({
  city: z.string().min(2, 'Название города должно содержать минимум 2 символа').max(100),
});

export const checkoutItemSchema = z.object({
  sku: z.union([z.string(), z.number()]).optional(),
  offerId: z.string().optional(),
  name: z.string().min(1, 'Название товара обязательно'),
  quantity: z.number().int().positive('Количество должно быть положительным числом'),
  price: z.number().nonnegative('Цена не может быть отрицательной'),
  weightGrams: z.number().positive().optional(),
});

export const deliveryCheckoutSchema = z.object({
  phone: z.string().min(5).max(20),
  city: z.string().min(2).max(100),
  items: z.array(checkoutItemSchema).min(1, 'Корзина не может быть пустой'),
  mapPointId: z.union([z.string(), z.number()]).optional(),
});

export const authRegisterSchema = z.object({
  email: z.string().email('Некорректный email адрес'),
  password: z.string().min(6, 'Пароль должен содержать минимум 6 символов'),
  companyName: z.string().optional(),
});

export const authLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const credentialsSchema = z.object({
  ozonClientId: z.string().min(1, 'Client-Id обязателен'),
  ozonApiKey: z.string().min(1, 'Api-Key обязателен'),
  yandexMapsApiKey: z.string().optional(),
});

export const siteSettingsSchema = z.object({
  theme: z.enum(['light', 'dark', 'auto']).optional(),
  defaultCity: z.string().optional(),
  autoDetectCity: z.boolean().optional(),
  showMap: z.boolean().optional(),
  mapProvider: z.string().optional(),
  fallbackMode: z.enum(['block', 'deferred', 'fixed', 'manual']).optional(),
  fixedDeliveryPrice: z.union([z.string(), z.number()]).optional(),
  freeDeliveryThreshold: z.union([z.string(), z.number()]).nullable().optional(),
  deliveryPriceMarkup: z.union([z.string(), z.number()]).optional(),
  telemetryEnabled: z.boolean().optional(),
});
