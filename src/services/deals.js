// Слой сервісів «Угода»: усі звернення до бази для пропозицій, броні, кабінетів
// і сповіщень — в одному місці. Інтерфейс не знає про Supabase напряму,
// тому бекенд можна змінити, не переписуючи екрани.
import { supabase } from "../supabaseClient";

// Людські пояснення відмов, які повертають серверні функції
export const REASON_TEXT = {
  busy: "Техніка вже зайнята в цей період",
  unavailable: "Власник позначив техніку як недоступну",
  already_proposed: "Цю техніку вже запропоновано по цій заявці",
  anonymous_client: "Клієнт без акаунта: підтвердьте оренду за телефоном",
  request_closed: "Заявка вже закрита",
  request_not_found: "Заявку не знайдено",
  listing_not_found: "Оголошення не знайдено",
  bad_dates: "Перевірте дати: кінець раніше за початок",
  not_found: "Запис не знайдено",
  already_answered: "На це вже відповіли",
  expired: "Час на відповідь минув — попросіть диспетчера надіслати пропозицію знову",
  not_reserved: "Бронь уже підтверджено або скасовано",
  not_active: "Бронь уже не активна",
  offline: "Немає з'єднання з базою",
  past: "Дата початку вже минула — оберіть сьогодні або пізніше",
  duplicate: "Ви вже надсилали таку саму заявку на ці дати",
  own_listing: "Це ваша власна техніка",
  no_profile: "Профіль не знайдено — вийдіть і увійдіть знову",
  has_booking: "Оренду вже підтверджено — для скасування зверніться до диспетчера",
  already_cancelled: "Заявку вже скасовано",
  no_listing: "У заявці не вибрано техніку",
  is_dispatcher: "Диспетчера не можна змінити чи видалити з сайту",
  self: "Себе видалити не можна",
  has_active_bookings: "У користувача є активні оренди — спершу скасуйте їх у панелі диспетчера",
  not_owner: "Відгукуватись можуть власники техніки (кабінет власника)",
  closed: "Заявку вже закрито або знято з дошки",
  own_request: "Це ваша власна заявка",
  not_your_listing: "Оберіть свою техніку",
  wrong_type: "Тип техніки не збігається із заявкою",
  already_responded: "Ви вже відгукнулись цією технікою",
  already_chosen: "Клієнт уже обрав вашу пропозицію — зверніться до диспетчера",
  bad_price: "Вкажіть ціну більше нуля",
  bad_unit: "Невірна одиниця ціни",
  bad_role: "Недопустима роль",
  blocked: "Ваш акаунт заблоковано. Зв'яжіться з диспетчером",
  too_many_days: "Забагато днів за раз — позначайте до року",
  bad_name: "Вкажіть ім'я (мінімум 2 літери)",
  bad_contact: "Вкажіть номер телефону (мін. 9 цифр) або Telegram @username",
  bad_type: "Оберіть тип техніки зі списку",
  bad_region: "Вкажіть місто чи область",
  too_many: "Забагато заявок за короткий час. Зачекайте трохи або зателефонуйте нам",
  use_account: "Ви увійшли в акаунт — заявка подається з кабінету",
};
export const reasonText = (res) => REASON_TEXT[res?.reason] || res?.message || "Не вдалося виконати дію";

// Виклик серверної функції: завжди повертає { ok, reason?, ...дані }
async function call(fn, args) {
  if (!supabase) return { ok: false, reason: "offline" };
  try {
    const { data, error } = await supabase.rpc(fn, args);
    if (error) return { ok: false, reason: "error", message: error.message };
    return data && typeof data === "object" && "ok" in data ? data : { ok: true, data };
  } catch (e) {
    return { ok: false, reason: "offline", message: e.message };
  }
}

// ---- Диспетчер ----
export const proposeOffer = (requestId, listingId, dateFrom, dateTo) =>
  call("propose_offer", { p_request_id: requestId, p_listing_id: listingId, p_date_from: dateFrom, p_date_to: dateTo });
export const confirmBooking = (bookingId) => call("confirm_booking", { p_booking_id: bookingId });
export const cancelBooking = (bookingId, reason) => call("cancel_booking", { p_booking_id: bookingId, p_reason: reason || null });
export const createManualBooking = (requestId, listingId, dateFrom, dateTo) =>
  call("create_manual_booking", { p_request_id: requestId, p_listing_id: listingId, p_date_from: dateFrom, p_date_to: dateTo });

export const declineListingRequest = (requestId, reason) =>
  call("decline_listing_request", { p_request_id: requestId, p_reason: reason || null });
// Прибрати з диспетчерської заявки, дати яких уже минули (у базі вони лишаються з позначкою archived_at)
export const archiveRequests = (ids) => call("archive_requests", { p_ids: ids });
// Заявка неактуальна: остання дата робіт уже минула, а угоду не закрито
export const isStaleRequest = (r, today = todayStr()) => {
  const end = r && (r.dateTo || r.dateFrom);
  return !!end && String(end).slice(0, 10) < today && r.status !== "taken";
};
export const setUserRole = (userId, role) => call("set_user_role", { p_user_id: userId, p_role: role });
export const deleteUser = (userId) => call("delete_user", { p_user_id: userId });
export const setUserBlocked = (userId, blocked) => call("set_user_blocked", { p_user_id: userId, p_blocked: !!blocked });

// ---- Календар техніки: дні, які власник позначив зайнятими вручну ----
export const setListingDays = (listingId, days, busy) => call("set_listing_days", { p_listing_id: listingId, p_days: days, p_busy: !!busy });
export async function fetchBlockDays() {
  const res = await call("listing_block_days", {});
  return res.ok && Array.isArray(res.data) ? res.data : [];
}

// ---- Перегляди техніки: лічильник, кабінет власника ----
const visitorId = () => {
  try {
    let v = localStorage.getItem("tm_vid");
    if (!v || v.length < 8) {
      v = (window.crypto && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2)).replace(/[^A-Za-z0-9_-]/g, "");
      localStorage.setItem("tm_vid", v);
    }
    return v;
  } catch (e) {
    return null;
  }
};
const seenNow = new Set();
// Один виклик на техніку за сесію сторінки; сервер ще раз рахує лише один перегляд на добу від одного відвідувача.
export async function trackView(listingId) {
  if (!supabase || !listingId || seenNow.has(listingId)) return;
  seenNow.add(listingId);
  await call("track_listing_view", { p_listing_id: listingId, p_visitor: visitorId() });
}
export async function fetchListingStats() {
  const res = await call("listing_stats", {});
  return res.ok && Array.isArray(res.data) ? res.data : [];
}
export async function fetchListingViewers(listingId, limit = 50) {
  const res = await call("listing_viewers", { p_listing_id: listingId, p_limit: limit });
  return res.ok && Array.isArray(res.data) ? res.data : [];
}
// true лише один раз для щойно зареєстрованого акаунта — тоді надсилаємо Telegram-повідомлення диспетчеру
export async function claimRegistrationNotice() {
  const res = await call("claim_registration_notice", {});
  return res.ok && res.data === true;
}

// Повідомлення в Telegram диспетчера: лише для користувачів, що увійшли (сервер перевіряє токен)
export async function notifyDispatcher(payload) {
  if (!supabase) return;
  try {
    const { data } = await supabase.auth.getSession();
    const token = data && data.session && data.session.access_token;
    if (!token) return;
    const r = await fetch("/api/notify", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload.kind ? payload : { ...payload, contact: String(payload.contact || "").trim().length >= 5 ? payload.contact : "не вказано" }),
    });
    if (!r.ok) console.warn("notify failed:", r.status);
  } catch (e) {
    console.warn("notify error:", e && e.message);
  }
}

// Заявка БЕЗ реєстрації: ім'я + контакт + що потрібно. Сервер перевіряє поля, ліміти та «пастку для ботів» (hp).
export async function submitGuestRequest(d) {
  const payload = {
    p_type: d.type,
    p_region: d.region,
    p_date_from: d.dateFrom || null,
    p_date_to: d.dateTo || null,
    p_with_operator: !!d.withOperator,
    p_comment: d.comment || null,
    p_contact: d.contact,
    p_name: d.requesterName,
    p_hp: d.hp || null,
  };
  const res = d.clickId ? await call("tm_submit_ad", {payload,click_id:d.clickId,guest:true}) : await call("submit_guest_request",payload);
  if (res.ok && res.notify_token) notifyGuestRequest(res.request_id, res.notify_token);
  return res;
}
// Telegram про гостьову заявку: сервер бере дані з бази за одноразовим ключем — підробити повідомлення неможливо
export async function notifyGuestRequest(requestId, notifyToken) {
  try {
    const r = await fetch("/api/notify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "guest_request", requestId, token: notifyToken }),
    });
    if (!r.ok) console.warn("guest notify failed:", r.status);
  } catch (e) {
    console.warn("guest notify error:", e && e.message);
  }
}

// ---- Дошка запитів ----
export async function fetchPublicWanted() {
  const res = await call("public_wanted", {});
  return res.ok && Array.isArray(res.data) ? res.data : [];
}
export const respondToWanted = (requestId, listingId, price, unit, note) =>
  call("respond_to_wanted", { p_request_id: requestId, p_listing_id: listingId, p_price: price || null, p_price_unit: unit || null, p_note: note || null });
export const chooseResponse = (responseId) => call("choose_response", { p_response_id: responseId });
export const setRequestPublic = (requestId, isPublic) => call("set_request_public", { p_request_id: requestId, p_public: !!isPublic });
export const withdrawResponse = (responseId) => call("withdraw_response", { p_response_id: responseId });
export async function fetchOwnerResponses() {
  const res = await call("owner_responses", {});
  return res.ok && Array.isArray(res.data) ? res.data : [];
}

// ---- Клієнт ----
// Забронювати конкретну техніку на дати: заявка одразу йде диспетчеру
export const requestListing = (listingId, dateFrom, dateTo, comment, withOperator) =>
  call("request_listing", {
    p_listing_id: listingId, p_date_from: dateFrom, p_date_to: dateTo,
    p_comment: comment || null, p_with_operator: !!withOperator,
  });
export const cancelMyRequest = (requestId) => call("cancel_my_request", { p_request_id: requestId });
export const respondToOffer = (offerId, action, reason) =>
  call("respond_to_offer", { p_offer_id: offerId, p_action: action, p_reason: reason || null });

const EMPTY_CLIENT = { requests: [], offers: [], bookings: [] };
export async function fetchClientCabinet() {
  const res = await call("client_cabinet", {});
  return res.ok && res.data ? { ...EMPTY_CLIENT, ...res.data } : EMPTY_CLIENT;
}

// ---- Власник ----
export async function fetchOwnerCabinet() {
  const res = await call("owner_cabinet", {});
  return res.ok && res.data && Array.isArray(res.data.bookings) ? res.data.bookings : [];
}

// ---- Каталог: зайнятість техніки без даних про клієнтів ----
export async function fetchListingBusy() {
  const res = await call("listing_busy", {});
  return res.ok && Array.isArray(res.data) ? res.data : [];
}

// ---- Диспетчер: усі пропозиції, броні та журнал ----
export async function fetchDispatcherDeals() {
  if (!supabase) return { offers: [], bookings: [], events: [], responses: [] };
  const [o, b, e, w] = await Promise.all([
    supabase.from("offers").select("*").order("created_at", { ascending: true }),
    supabase.from("bookings").select("*").order("created_at", { ascending: true }),
    supabase.from("activity_log").select("*").order("created_at", { ascending: true }).limit(1000),
    supabase.from("wanted_responses").select("*").order("created_at", { ascending: true }),
  ]);
  const err = o.error || b.error || e.error || w.error;
  if (err) console.error("Supabase load (deals) failed:", err.message);
  return { offers: o.data || [], bookings: b.data || [], events: e.data || [], responses: w.data || [] };
}

// ---- Сповіщення ----
export async function fetchNotifications(limit = 40) {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) {
    console.error("Supabase load (notifications) failed:", error.message);
    return [];
  }
  return data || [];
}

export async function markNotificationsRead(ids) {
  if (!supabase) return;
  let q = supabase.from("notifications").update({ read_at: new Date().toISOString() }).is("read_at", null);
  if (Array.isArray(ids)) q = q.in("id", ids);
  const { error } = await q;
  if (error) console.error("Supabase update (notifications) failed:", error.message);
}

// ---- Допоміжне: статуси броні й дати ----
const todayStr = () => new Date().toLocaleDateString("sv-SE"); // локальна дата YYYY-MM-DD

// Зберігаємо в базі reserved / confirmed / completed / cancelled, а «триває» і «завершена»
// для підтвердженої оренди визначаємо за датами.
export function bookingPhase(b, today = todayStr()) {
  if (b.status === "cancelled") return "cancelled";
  if (b.status === "reserved") return "reserved";
  if (b.status === "completed" || b.date_to < today) return "completed";
  if (b.date_from <= today) return "active";
  return "confirmed";
}

export const fmtDate = (d) => {
  if (!d) return "—";
  const [y, m, day] = String(d).slice(0, 10).split("-");
  return `${day}.${m}.${y}`;
};
export const fmtPeriod = (a, b) => (a && b ? `${fmtDate(a)} — ${fmtDate(b)}` : "період не вказано");
export const fmtDateTime = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleString("uk-UA", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
};

// Кількість днів у періоді (включно з обома кінцями) — для орієнтовної вартості
export const daysInclusive = (from, to) => {
  if (!from || !to || to < from) return 0;
  return Math.round((new Date(to) - new Date(from)) / 86400000) + 1;
};
export const rangesOverlap = (aFrom, aTo, bFrom, bTo) => aFrom <= bTo && bFrom <= aTo;
export const todayLocal = () => todayStr();

export const BUDGET_UNITS = [
  ["зміну", "за зміну"],
  ["добу", "за добу"],
  ["год", "за годину"],
  ["період", "за весь період"],
];
export const unitLabel = (u) => (BUDGET_UNITS.find((x) => x[0] === u) || [u, u ? `за ${u}` : ""])[1];
