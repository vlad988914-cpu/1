// Будматеріали: залізобетонні вироби та сипучі. Секція на головній і коротка форма заявки.
import React, { useEffect, useRef, useState } from "react";
import { Field, ErrorText, inputStyle, primaryBtn } from "./ui.jsx";
import "./materials.css";

const COND = {
  new: { uk: "Новий", ru: "Новый", en: "New", many: { uk: "Нові", ru: "Новые", en: "New" } },
  used: { uk: "Б/у", ru: "Б/у", en: "Used", many: { uk: "Б/у", ru: "Б/у", en: "Used" } },
};

export const MATERIALS = [
  {
    id: "slab", group: "zbv", img: "/materials/slab.webp", cond: ["new", "used"],
    name: { uk: "Плити перекриття", ru: "Плиты перекрытия", en: "Floor slabs" },
    desc: {
      uk: "Багатопустотні плити для будинків, гаражів і складів.",
      ru: "Многопустотные плиты для домов, гаражей и складов.",
      en: "Hollow-core slabs for houses, garages and warehouses.",
    },
  },
  {
    id: "road", group: "zbv", img: "/materials/road.webp", cond: ["new", "used"],
    name: { uk: "Дорожні плити", ru: "Дорожные плиты", en: "Road slabs" },
    desc: {
      uk: "Для під’їздів, будмайданчиків і тимчасових доріг.",
      ru: "Для подъездов, стройплощадок и временных дорог.",
      en: "For driveways, building sites and temporary roads.",
    },
  },
  {
    id: "blocks", group: "zbv", img: "/materials/blocks.webp", cond: ["new", "used"],
    name: { uk: "Фундаментні блоки", ru: "Фундаментные блоки", en: "Foundation blocks" },
    desc: {
      uk: "Блоки ФБС для фундаментів, підвалів і підпірних стін.",
      ru: "Блоки ФБС для фундаментов, подвалов и подпорных стен.",
      en: "Solid blocks for foundations, basements and retaining walls.",
    },
  },
  {
    id: "sand", group: "bulk", img: "/materials/sand.webp", cond: ["new"],
    name: { uk: "Пісок", ru: "Песок", en: "Sand" },
    desc: {
      uk: "Для розчинів, стяжки, підсипки та благоустрою.",
      ru: "Для растворов, стяжки, подсыпки и благоустройства.",
      en: "For mortar, screed, backfill and landscaping.",
    },
  },
  {
    id: "gravel", group: "bulk", img: "/materials/gravel.webp", cond: ["new"],
    name: { uk: "Щебінь", ru: "Щебень", en: "Crushed stone" },
    desc: {
      uk: "Для бетону, основ під фундамент, доріг і майданчиків.",
      ru: "Для бетона, оснований под фундамент, дорог и площадок.",
      en: "For concrete, foundation beds, roads and yards.",
    },
  },
  {
    id: "rubble", group: "bulk", img: "/materials/rubble.webp", cond: ["used"],
    name: { uk: "Щебінь б/у (вторинний)", ru: "Щебень б/у (вторичный)", en: "Recycled crushed concrete" },
    desc: {
      uk: "Дроблений бетон для відсипки доріг, основ і вирівнювання ділянки.",
      ru: "Дроблёный бетон для отсыпки дорог, оснований и выравнивания участка.",
      en: "Crushed concrete for road base, sub-base and levelling.",
    },
  },
];

const UI = {
  uk: {
    label: "БУДМАТЕРІАЛИ", title: "Будматеріали з доставкою — нові та б/у",
    lead: "Залізобетонні вироби й сипучі матеріали для вашого об’єкта. Залиште заявку: диспетчер уточнить наявність, ціну та доставку.",
    zbv: "Залізобетонні вироби", bulk: "Сипучі матеріали", order: "Дізнатися ціну", state: "Стан",
    credits: "Фото ілюстративні, обрізані. Автори:",
  },
  ru: {
    label: "СТРОЙМАТЕРИАЛЫ", title: "Стройматериалы с доставкой — новые и б/у",
    lead: "Железобетонные изделия и сыпучие материалы для вашего объекта. Оставьте заявку: диспетчер уточнит наличие, цену и доставку.",
    zbv: "Железобетонные изделия", bulk: "Сыпучие материалы", order: "Узнать цену", state: "Состояние",
    credits: "Фото иллюстративные, обрезаны. Авторы:",
  },
  en: {
    label: "BUILDING MATERIALS", title: "Building materials delivered — new and used",
    lead: "Precast concrete and bulk materials for your site. Send a request and the dispatcher will confirm availability, price and delivery.",
    zbv: "Precast concrete", bulk: "Bulk materials", order: "Get a price", state: "Condition",
    credits: "Illustrative photos, cropped. Authors:",
  },
};

const CREDITS = [
  ["Elie Malti, CC BY-SA 4.0", "https://commons.wikimedia.org/w/index.php?curid=36333293"],
  ["Mateusz Konieczny, CC0", "https://commons.wikimedia.org/wiki/File:Bypass_road_made_of_big_concrete_plates.jpg"],
  ["Armcon Precast, CC BY 2.0", "https://www.flickr.com/photos/63067345@N06/8590144630"],
  ["cogdogblog, CC0", "https://www.flickr.com/photos/37996646802@N01/224099822"],
  ["ikewinski, CC BY 2.0", "https://www.flickr.com/photos/73449134@N04/8602625574"],
  ["brewbooks, CC BY-SA 2.0", "https://commons.wikimedia.org/w/index.php?curid=19924041"],
];

function MaterialCard({ m, lang, ui, onOrder }) {
  const [cond, setCond] = useState(m.cond[0]);
  return (
    <article className="mat-card">
      <div className="mat-photo">
        <img src={m.img} alt={m.name[lang] || m.name.uk} width="900" height="640" loading="lazy" decoding="async" />
      </div>
      <div className="mat-body">
        <h4 className="mat-name">{m.name[lang] || m.name.uk}</h4>
        <p className="mat-desc">{m.desc[lang] || m.desc.uk}</p>
        <div className="mat-cond" role="group" aria-label={ui.state}>
          {m.cond.map((c) => (
            <button key={c} type="button" aria-pressed={cond === c} onClick={() => setCond(c)}>
              {COND[c].many[lang] || COND[c].many.uk}
            </button>
          ))}
        </div>
        <button type="button" className="mat-order" onClick={() => onOrder(m.id, cond)}>
          {ui.order} <span aria-hidden="true">→</span>
        </button>
      </div>
    </article>
  );
}

export function MaterialsSection({ lang, onOrder }) {
  const ui = UI[lang] || UI.uk;
  const ref = useRef(null);
  // Пряме посилання /#budmaterialy (з реклами чи соцмереж): секція з'являється після рендера, тож прокручуємо самі
  useEffect(() => {
    if (window.location.hash !== "#budmaterialy") return undefined;
    const id = setTimeout(() => ref.current?.scrollIntoView({ block: "start" }), 300);
    return () => clearTimeout(id);
  }, []);
  return (
    <section id="budmaterialy" ref={ref} className="mat-section" data-scene aria-labelledby="mat-title">
      <h2 id="mat-title" className="mat-title">{ui.title}</h2>
      <p className="mat-lead">{ui.lead}</p>
      <a className="mat-catalog" href="/budmaterialy/">
        {lang === "ru" ? "Каталог стройматериалов" : lang === "en" ? "Building materials catalog" : "Каталог будматеріалів"} →
      </a>
      {["zbv", "bulk"].map((group) => (
        <div key={group}>
          <h3 className="mat-group">{ui[group]}</h3>
          <div className="mat-grid">
            {MATERIALS.filter((m) => m.group === group).map((m) => (
              <MaterialCard key={m.id} m={m} lang={lang} ui={ui} onOrder={onOrder} />
            ))}
          </div>
        </div>
      ))}
      <p className="mat-credits">
        {ui.credits}{" "}
        {CREDITS.map(([who, href], i) => (
          <React.Fragment key={href}>
            {i > 0 && "; "}
            <a href={href} target="_blank" rel="noopener noreferrer">{who}</a>
          </React.Fragment>
        ))}
        .
      </p>
    </section>
  );
}

export const materialsLabel = (lang) => (UI[lang] || UI.uk).label;

// Заявка на матеріали. У базі тип обирається лише з переліку техніки, тому шлемо тип машини доставки
// (сипучі — «Самоскид», плити й блоки — «Маніпулятор»), а що саме потрібно — першим рядком коментаря (українською).
export function MaterialsRequestForm({ onSubmit, user, initial, lang, cities }) {
  // Generic /budmaterialy/ links use slab without a condition. Product cards specify both.
  const generic = !initial?.fromAI && initial?.material === "slab" && initial.condition == null;
  const first = generic ? null : MATERIALS.find((m) => m.id === initial?.material);
  const [form, setForm] = useState({
    material: first?.id || "",
    cond: first?.cond.includes(initial?.condition) ? initial.condition : initial?.fromAI && first?.cond.length > 1 ? "" : first?.cond[0] || "",
    qty: initial?.fromAI ? (initial.quantity || "").slice(0,60) : "",
    region: cities.includes(initial?.region) ? initial.region : initial?.fromAI ? "" : "Миколаїв",
    address: "",
    phone: user?.phone || "",
    details: initial?.fromAI ? (initial.comment || "").slice(0,200) : "",
    hp: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const pending = useRef(false);
  const material = MATERIALS.find((m) => m.id === form.material);
  const set = (key) => (event) => {
    const value = event.target.value;
    setForm((cur) => ({ ...cur, [key]: value }));
    setError("");
  };
  const setMaterial = (event) => {
    const next = MATERIALS.find((m) => m.id === event.target.value);
    if (!next) return;
    setForm((cur) => ({ ...cur, material: next.id, cond: next.cond.includes(cur.cond) ? cur.cond : next.cond[0] }));
    setError("");
  };

  const submit = async (event) => {
    event.preventDefault();
    if (pending.current) return;
    if (!material) {
      setError("Оберіть матеріал.");
      return;
    }
    if (!form.region || !form.cond) {
      setError(!form.region ? "Вкажіть місто доставки." : "Оберіть стан матеріалу.");
      return;
    }
    const contact = form.phone.trim();
    const digits = contact.replace(/\D/g, "");
    if (!/^[+()\d\s.-]+$/.test(contact) || digits.length < 9 || digits.length > 13) {
      setError("Вкажіть номер телефону від 9 до 13 цифр.");
      return;
    }
    const address = form.address.trim();
    const qty = form.qty.trim();
    if (form.region === "Інше" && !address) {
      setError("Вкажіть населений пункт.");
      return;
    }
    pending.current = true;
    setSubmitting(true);
    try {
      const comment = [
        `БУДМАТЕРІАЛИ: ${material.name.uk} (${COND[form.cond].uk.toLowerCase()})`,
        `Кількість: ${qty || "уточнити телефоном"}`,
        `Доставка: ${address || form.region}`,
        form.details.trim(),
      ].filter(Boolean).join("\n");
      const ok = await onSubmit({
        type: material.group === "bulk" ? "Самоскид" : "Маніпулятор",
        region: form.region === "Інше" ? address.slice(0, 80) : form.region,
        contact,
        comment,
        requesterName: user?.name || "",
        isPublic: false,
        hp: form.hp,
      });
      if (ok === false) setError("Заявку не надіслано. Спробуйте ще раз або зателефонуйте диспетчеру.");
    } catch {
      setError("Не вдалося надіслати заявку. Перевірте з’єднання та спробуйте ще раз.");
    } finally {
      pending.current = false;
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} style={{ display: "grid", gap: 12 }}>
      <Field label="Матеріал">
        <select required value={form.material} onChange={setMaterial} style={inputStyle}>
          <option disabled value="">Оберіть матеріал</option>
          {MATERIALS.map((m) => <option key={m.id} value={m.id}>{m.name[lang] || m.name.uk}</option>)}
        </select>
      </Field>
      {material?.cond.length > 1 && <Field label="Стан">
        <select required value={form.cond} onChange={set("cond")} style={inputStyle}>
          <option value="" disabled>{lang === "en" ? "Choose condition" : lang === "ru" ? "Выберите состояние" : "Оберіть стан"}</option>
          {material.cond.map((c) => <option key={c} value={c}>{COND[c][lang] || COND[c].uk}</option>)}
        </select>
      </Field>}
      <Field label="Місто">
        <select required value={form.region} onChange={(event) => { const region = event.target.value; setForm((cur) => ({ ...cur, region, address: "" })); setError(""); }} style={inputStyle}>
          <option value="" disabled>{lang === "en" ? "Choose the delivery city" : lang === "ru" ? "Выберите город доставки" : "Оберіть місто доставки"}</option>
          {cities.map((c) => <option key={c}>{c}</option>)}
          <option>Інше</option>
        </select>
      </Field>
      <Field label="Телефон">
        <input type="tel" autoComplete="tel" required maxLength={32} value={form.phone} onChange={set("phone")} placeholder="+380…" style={inputStyle} />
      </Field>
      {form.region === "Інше" && <Field label="Населений пункт і район">
        <input required maxLength={140} value={form.address} onChange={set("address")} placeholder="Місто або село" style={inputStyle} />
      </Field>}
      <details open={initial?.fromAI || undefined}>
        <summary style={{ cursor: "pointer", padding: "10px 0" }}>Кількість, адреса та деталі (необов’язково)</summary>
        <div style={{ display: "grid", gap: 12 }}>
          <Field label="Кількість">
            <input maxLength={60} value={form.qty} onChange={set("qty")} placeholder={material?.group === "bulk" ? "Наприклад, 20 тонн" : "Наприклад, 12 штук"} style={inputStyle} />
          </Field>
          {form.region !== "Інше" && <Field label="Адреса доставки">
            <input maxLength={140} value={form.address} onChange={set("address")} placeholder="Вулиця, район або населений пункт" style={inputStyle} />
          </Field>}
          <Field label="Розміри, марка, побажання (необов’язково)">
            <textarea rows={2} maxLength={200} value={form.details} onChange={set("details")} style={{ ...inputStyle, resize: "vertical" }} />
          </Field>
        </div>
      </details>
      {!user && <input aria-hidden="true" name="hp_chk" tabIndex={-1} autoComplete="off" value={form.hp} onChange={set("hp")} style={{ position: "absolute", left: "-9999px", width: 1 }} />}
      {error && <div role="alert"><ErrorText>{error}</ErrorText></div>}
      <button className="btn-premium-hover" type="submit" disabled={submitting} style={primaryBtn}>
        {submitting ? "Надсилаємо…" : "Надіслати заявку"}
      </button>
      <div style={{ fontSize: 13, color: "#FFE6D0" }}>Вартість матеріалів і доставки розраховує особисто Володимир.</div>
    </form>
  );
}
