/**
 * Admin Auth Routes (регистрация, вход, демо-режим, JWT).
 */

import type { FastifyPluginAsync } from 'fastify';
import crypto from 'node:crypto';
import { eq } from 'drizzle-orm';
import { db, schema } from '../../db/index.js';
import { authRegisterSchema, authLoginSchema } from '../../middleware/validation.js';

function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password + '_ozon_tilda_salt').digest('hex');
}

export const adminAuthRoutes: FastifyPluginAsync = async (fastify) => {
  /**
   * POST /admin/auth/demo — быстрый вход для локальной разработки и демо
   */
  fastify.post('/admin/auth/demo', async () => {
    const demoEmail = 'demo@store.ru';
    let accountId = 'acc_demo_store';

    try {
      let existing = await db.query.accounts.findFirst({
        where: eq(schema.accounts.email, demoEmail),
      });

      if (!existing) {
        const [created] = await db
          .insert(schema.accounts)
          .values({
            email: demoEmail,
            passwordHash: hashPassword('demo123'),
            companyName: 'Тестовый магазин Тильда (Демо)',
          })
          .returning();

        existing = created;

        const [site] = await db
          .insert(schema.sites)
          .values({
            accountId: existing!.id,
            name: 'Демо магазин одежды (Tilda)',
            domain: 'store.tilda.ws',
            siteToken: 'st_demo_tilda_ozon_token_123',
            webhookSecret: 'whsec_demo_secret_456',
          })
          .returning();

        await db.insert(schema.siteSettings).values({
          siteId: site!.id,
          defaultCity: 'Москва',
          fixedDeliveryPrice: '350',
          freeDeliveryThreshold: '5000',
        });
      }

      if (existing) {
        accountId = existing.id;
      }
    } catch (err) {
      console.warn('[AdminAuth] DB offline or uninitialized, generating standalone dev token');
    }

    const token = (fastify as any).jwt.sign({
      accountId,
      email: demoEmail,
    });

    return {
      token,
      account: {
        id: accountId,
        email: demoEmail,
        companyName: 'Тестовый магазин Тильда (Демо)',
      },
    };
  });

  /**
   * POST /admin/auth/register — регистрация продавца
   */
  fastify.post('/admin/auth/register', async (request, reply) => {
    const validation = authRegisterSchema.safeParse(request.body);
    if (!validation.success) {
      return reply.code(400).send({ error: validation.error.errors[0]?.message });
    }

    const { email, password, companyName } = validation.data;
    const cleanEmail = email.toLowerCase().trim();

    try {
      const existing = await db.query.accounts.findFirst({
        where: eq(schema.accounts.email, cleanEmail),
      });

      if (existing) {
        return reply.code(400).send({ error: 'Пользователь с таким email уже существует' });
      }

      const passwordHash = hashPassword(password);
      const [account] = await db
        .insert(schema.accounts)
        .values({
          email: cleanEmail,
          passwordHash,
          companyName: companyName || null,
        })
        .returning();

      const siteToken = 'st_' + crypto.randomBytes(16).toString('hex');
      const webhookSecret = crypto.randomBytes(16).toString('hex');

      const [site] = await db
        .insert(schema.sites)
        .values({
          accountId: account!.id,
          name: 'Мой магазин на Tilda',
          siteToken,
          webhookSecret,
        })
        .returning();

      await db.insert(schema.siteSettings).values({
        siteId: site!.id,
      });

      const token = (fastify as any).jwt.sign({
        accountId: account!.id,
        email: account!.email,
      });

      return {
        token,
        account: {
          id: account!.id,
          email: account!.email,
          companyName: account!.companyName,
        },
      };
    } catch (err: any) {
      return reply.code(500).send({ error: `Ошибка базы данных: ${err.message}` });
    }
  });

  /**
   * POST /admin/auth/login — вход продавца
   */
  fastify.post('/admin/auth/login', async (request, reply) => {
    const validation = authLoginSchema.safeParse(request.body);
    if (!validation.success) {
      return reply.code(400).send({ error: validation.error.errors[0]?.message });
    }

    const { email, password } = validation.data;
    const cleanEmail = email.toLowerCase().trim();

    try {
      const account = await db.query.accounts.findFirst({
        where: eq(schema.accounts.email, cleanEmail),
      });

      if (!account || account.passwordHash !== hashPassword(password)) {
        return reply.code(401).send({ error: 'Неверный email или пароль' });
      }

      const token = (fastify as any).jwt.sign({
        accountId: account.id,
        email: account.email,
      });

      return {
        token,
        account: {
          id: account.id,
          email: account.email,
          companyName: account.companyName,
        },
      };
    } catch (err: any) {
      return reply.code(500).send({ error: `Ошибка базы данных: ${err.message}` });
    }
  });

  /**
   * GET /admin/auth/me — текущий профиль
   */
  fastify.get(
    '/admin/auth/me',
    {
      onRequest: [(fastify as any).authenticate],
    },
    async (request) => {
      const user = (request as any).user;
      try {
        const account = await db.query.accounts.findFirst({
          where: eq(schema.accounts.id, user.accountId),
        });

        if (account) {
          return {
            id: account.id,
            email: account.email,
            companyName: account.companyName,
          };
        }
      } catch {
        // noop
      }

      return {
        id: user.accountId,
        email: user.email || 'seller@store.ru',
        companyName: 'Кабинет продавца',
      };
    }
  );
};
