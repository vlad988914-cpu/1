// Google Ads: мітки наявних дій-конверсій у Google tag.
export const AW_ID = "AW-18540775028";
export const LABEL_LEAD = "1ZaNCOLE5qsdEPSM94hF";
export const LABEL_CALL = "7OaLCOeh58AdEPSM94hF"; // клік по номеру телефону
export const LABEL_SIGNUP = "pmnRCLWb58AdEPSM94hF"; // новий акаунт

function send(label, name, params = {}) {
  try {
    if (typeof window === "undefined" || typeof window.gtag !== "function") return;
    window.gtag("event", name);
    window.gtag("event", "conversion", { send_to: `${AW_ID}/${label}`, ...params });
  } catch {
    /* трекінг ніколи не ламає сайт */
  }
}

// Для заявки з акаунта створюємо ID надсилання після успішного INSERT.
export function trackLead(requestId) {
  try {
    const id = requestId === undefined ? globalThis.crypto.randomUUID() : requestId;
    if (!id || String(id) === "0") return;
    send(LABEL_LEAD, "generate_lead", {
      value: 1.0,
      currency: "UAH",
      transaction_id: `request-${id}`,
    });
  } catch {
    /* Помилка аналітики не впливає на вже збережену заявку. */
  }
}
export const trackCall = () => send(LABEL_CALL, "phone_call_click");
// Відкриття форми — окрема подія, не конверсія. Жодних даних заявки.
export function trackFormOpen() {
  try { window.gtag?.("event", "request_form_open"); } catch { /* трекінг не ламає сайт */ }
}
export const trackSignup = () => send(LABEL_SIGNUP, "sign_up");
