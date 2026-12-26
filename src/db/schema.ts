import { sql } from "drizzle-orm";
import { boolean, customType, index, integer, jsonb, pgTable, serial, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import type { Product, Settings } from "@/lib/store";

const binary = customType<{data: Buffer}>({ dataType() { return "bytea"; } });
const date = (name: string) => timestamp(name, { withTimezone: true });
const created = () => date("created_at").defaultNow().notNull();

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  role: text("role", { enum: ["customer", "guest", "admin"] }).notNull().default("customer"),
  firstName: text("first_name").default("").notNull(),
  lastName: text("last_name").default("").notNull(),
  username: text("username"),
  phone: text("phone").unique(),
  password: text("password"),
  factorKey: text("factor_key"),
  factorBackup: text("factor_backup"),
  factorCounter: integer("factor_counter").default(-1).notNull(),
  blocked: boolean("blocked").default(false).notNull(),
  createdAt: created(),
}, table => [
  uniqueIndex("user_role_name").on(table.role, table.username),
  uniqueIndex("single_owner").on(table.role).where(sql`${table.role} = 'admin'`),
]);

export const sessions = pgTable("sessions", {
  digest: text("digest").primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expires: date("expires").notNull(),
}, table => [index("session_user").on(table.userId), index("session_expiry").on(table.expires)]);

export const enrollment = pgTable("owner_enrollment", {
  id: integer("id").primaryKey(),
  digest: text("digest").notNull(),
  expires: date("expires").notNull(),
});

export const attempts = pgTable("request_counters", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  expires: date("expires").notNull(),
}, table => [index("request_expiry").on(table.expires)]);

export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  byAdmin: boolean("by_admin").default(false).notNull(),
  text: text("text").notNull().default(""),
  photo: binary("photo"),
  seen: boolean("seen").default(false).notNull(),
  createdAt: created(),
}, table => [index("message_thread").on(table.userId, table.id)]);

export const feedback = pgTable("feedback", {
  id: serial("id").primaryKey(),
  userId: uuid("user_id").references(() => users.id, {onDelete: "set null"}),
  rating: integer("rating").notNull(),
  question: text("question").notNull(),
  category: text("category").notNull(),
  text: text("text").notNull(),
  createdAt: created(),
});

export const media = pgTable("media", {
  id: uuid("id").defaultRandom().primaryKey(),
  code: text("code").notNull().unique(),
  photo: binary("photo").notNull(),
  createdAt: created(),
});

export const storefront = pgTable("storefront", {
  id: integer("id").primaryKey(),
  settings: jsonb("settings").$type<Settings>().notNull(),
  products: jsonb("products").$type<Product[]>().notNull(),
  revision: integer("revision").notNull(),
});
