import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core';
export const leads = sqliteTable('leads', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  phone: text('phone').notNull(),
  area: text('area').notNull(),
  room: text('room').notNull(),
  wishes: text('wishes').notNull(),
  context: text('context').notNull(),
  page: text('page').notNull(),
  createdAt: text('created_at').notNull(),
  consent: integer('consent').notNull(),
  status: text('status').notNull().default('new'),
  telegramStatus: text('telegram_status').notNull().default('not_requested'),
  telegramSentAt: text('telegram_sent_at'),
  telegramError: text('telegram_error'),
});

export const telegramSettings = sqliteTable('telegram_settings', {
  id: text('id').primaryKey(),
  encryptedToken: text('encrypted_token').notNull(),
  botUsername: text('bot_username').notNull(),
  chatId: text('chat_id'),
  chatTitle: text('chat_title'),
  updatedAt: text('updated_at').notNull(),
});
export const formChallenges=sqliteTable('form_challenges',{
  tokenHash:text('token_hash').primaryKey(),sessionHash:text('session_hash').notNull(),createdAt:integer('created_at').notNull(),expiresAt:integer('expires_at').notNull(),
},t=>[index('form_challenges_expires').on(t.expiresAt)]);
export const abuseWindows=sqliteTable('abuse_windows',{
  key:text('key').primaryKey(),hits:integer('hits').notNull(),expiresAt:integer('expires_at').notNull(),
},t=>[index('abuse_windows_expires').on(t.expiresAt)]);
