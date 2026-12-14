// Ready-made notifications for the "send notification" window: a built-in list
// plus what the admin edited, added or removed. No imports, so it runs under
// `node --test`.

export type TemplateAudience = "client" | "driver" | "all";

export interface TemplateText {
  title: string;
  titleAr: string;
  body: string;
  bodyAr: string;
}

export interface NotificationTemplate extends TemplateText {
  id: string;
  audience: TemplateAudience;
}

/** the admin's changes only, so a template added to the built-in list later still shows up */
export interface TemplateChanges {
  /** edited built-in templates and added ones, by id; the added ones in the order they were added */
  saved: Record<string, NotificationTemplate>;
  /** ids of the removed built-in templates */
  removed: string[];
}

export const NO_CHANGES: TemplateChanges = { saved: {}, removed: [] };

export const DEFAULT_TEMPLATES: NotificationTemplate[] = [
  {
    id: "pickup-delay",
    audience: "client",
    titleAr: "نعتذر عن تأخر الاستلام",
    title: "Sorry, your pickup is running late",
    bodyAr: "السائق متأخر قليلاً بسبب ضغط الطلبات، وسيصلك في أقرب وقت. شكراً لصبرك.",
    body: "Your driver is slightly delayed due to high demand and will be with you as soon as possible. Thank you for your patience.",
  },
  {
    id: "delivery-delay",
    audience: "client",
    titleAr: "نعتذر عن تأخر التسليم",
    title: "Sorry, your delivery is running late",
    bodyAr: "طلبك سيتأخر قليلاً عن الموعد، ونعمل على توصيله في أسرع وقت. نعتذر عن الإزعاج.",
    body: "Your order will arrive a little later than planned. We are working to get it to you as soon as possible. Sorry for the inconvenience.",
  },
  {
    id: "encourage-order",
    audience: "client",
    titleAr: "غسيلك علينا اليوم",
    title: "Leave the laundry to us today",
    bodyAr: "جهّز كيسك واطلب الاستلام الآن، ونرجعه لك نظيفاً ومرتباً.",
    body: "Get your bag ready and request a pickup now. We will bring it back clean and neatly folded.",
  },
  {
    id: "miss-you",
    audience: "client",
    titleAr: "اشتقنا لك",
    title: "We miss you",
    bodyAr: "مر وقت على آخر طلب لك في غِمار. أكياسك بانتظارك، اطلب الاستلام بضغطة واحدة.",
    body: "It has been a while since your last Ghimar order. Request a pickup in one tap.",
  },
  {
    id: "renew-package",
    audience: "client",
    titleAr: "حان وقت تجديد باقتك",
    title: "Time to renew your package",
    bodyAr: "جدّد باقتك الآن من التطبيق لتستمر خدمة الغسيل بدون انقطاع.",
    body: "Renew your package in the app now to keep your laundry service going without interruption.",
  },
  {
    id: "bags-expiring",
    audience: "client",
    titleAr: "أكياسك قاربت على الانتهاء",
    title: "Your bags expire soon",
    bodyAr: "لديك أكياس ستنتهي صلاحيتها قريباً. اطلب الاستلام الآن لتستفيد منها.",
    body: "You have bags that will expire soon. Request a pickup now to make use of them.",
  },
  {
    id: "thank-you",
    audience: "client",
    titleAr: "شكراً لثقتك بغِمار",
    title: "Thank you for trusting Ghimar",
    bodyAr: "نسعد بخدمتك دائماً، ورأيك يهمنا. لأي ملاحظة تواصل معنا من التطبيق.",
    body: "We are always happy to serve you, and your opinion matters. Contact us from the app with any feedback.",
  },
  {
    id: "driver-late",
    audience: "driver",
    titleAr: "لديك طلبات متأخرة",
    title: "You have late orders",
    bodyAr: "يرجى مراجعة الطلبات المتأخرة في التطبيق والتوجه إليها الآن.",
    body: "Please check your late orders in the app and head to them now.",
  },
  {
    id: "driver-encourage",
    audience: "driver",
    titleAr: "عمل رائع، استمر",
    title: "Great work, keep it up",
    bodyAr: "شكراً على مجهودك والتزامك بالمواعيد. أنت تصنع الفرق مع عملائنا.",
    body: "Thank you for your effort and for being on time. You make the difference for our clients.",
  },
  {
    id: "driver-status",
    audience: "driver",
    titleAr: "تذكير بتحديث حالة الطلب",
    title: "Reminder: update the order status",
    bodyAr: "يرجى تحديث حالة كل طلب في التطبيق فور الاستلام والتسليم، وإبقاء الموقع مفعّلاً.",
    body: "Please update each order in the app right after pickup and delivery, and keep your location on.",
  },
  {
    id: "high-demand",
    audience: "all",
    titleAr: "ضغط طلبات اليوم",
    title: "High demand today",
    bodyAr: "يوجد ضغط على الطلبات اليوم، وقد تتأخر بعض المواعيد. شكراً لتفهمكم.",
    body: "Demand is high today, so some appointments may run late. Thank you for understanding.",
  },
  {
    id: "app-update",
    audience: "all",
    titleAr: "تحديث جديد للتطبيق",
    title: "New app update",
    bodyAr: "يتوفر إصدار جديد من التطبيق. حدّثه الآن للحصول على أفضل تجربة.",
    body: "A new version of the app is available. Update now for the best experience.",
  },
];

export const TEXT_FIELDS = ["titleAr", "title", "bodyAr", "body"] as const;

export function sameText(a: TemplateText, b: TemplateText) {
  return TEXT_FIELDS.every((field) => a[field].trim() === b[field].trim());
}

/** what is offered: the admin's own templates (the newest first), then the built-in ones */
export function listTemplates(
  changes: TemplateChanges,
  defaults: NotificationTemplate[] = DEFAULT_TEMPLATES,
) {
  const builtIn = new Set(defaults.map(({ id }) => id));
  const added = Object.values(changes.saved).filter(({ id }) => !builtIn.has(id));
  return [
    ...added.reverse(),
    ...defaults
      .filter(({ id }) => !changes.removed.includes(id))
      .map((template) => changes.saved[template.id] ?? template),
  ];
}

/** the ones that suit who is being written to; those for everyone suit anybody */
export function templatesFor(templates: NotificationTemplate[], audience: TemplateAudience) {
  return templates.filter((t) => t.audience === audience || t.audience === "all");
}

/** adds a template, or replaces the one with the same id */
export function saveTemplate(changes: TemplateChanges, template: NotificationTemplate): TemplateChanges {
  return {
    saved: { ...changes.saved, [template.id]: template },
    removed: changes.removed.filter((id) => id !== template.id),
  };
}

export function removeTemplate(
  changes: TemplateChanges,
  id: string,
  defaults: NotificationTemplate[] = DEFAULT_TEMPLATES,
): TemplateChanges {
  const saved = { ...changes.saved };
  delete saved[id];
  const isBuiltIn = defaults.some((t) => t.id === id);
  return {
    saved,
    removed: isBuiltIn ? [...new Set([...changes.removed, id])] : changes.removed,
  };
}

/** the built-in templates as they were; the added ones stay */
export function restoreDefaults(
  changes: TemplateChanges,
  defaults: NotificationTemplate[] = DEFAULT_TEMPLATES,
): TemplateChanges {
  const builtIn = new Set(defaults.map(({ id }) => id));
  return {
    saved: Object.fromEntries(Object.entries(changes.saved).filter(([id]) => !builtIn.has(id))),
    removed: [],
  };
}

export function defaultsChanged(
  changes: TemplateChanges,
  defaults: NotificationTemplate[] = DEFAULT_TEMPLATES,
) {
  return changes.removed.length > 0 || defaults.some(({ id }) => id in changes.saved);
}

function isTemplate(value: unknown): value is NotificationTemplate {
  if (!value || typeof value !== "object") return false;
  const t = value as Record<string, unknown>;
  return (
    typeof t.id === "string" &&
    ["client", "driver", "all"].includes(t.audience as string) &&
    TEXT_FIELDS.every((field) => typeof t[field] === "string")
  );
}

/** reads what was stored, dropping anything damaged */
export function parseChanges(raw: string | null): TemplateChanges {
  if (!raw) return NO_CHANGES;
  try {
    const value = JSON.parse(raw);
    return {
      saved: Object.fromEntries(
        Object.entries(value?.saved ?? {}).filter(
          (entry): entry is [string, NotificationTemplate] =>
            isTemplate(entry[1]) && entry[1].id === entry[0],
        ),
      ),
      removed: Array.isArray(value?.removed)
        ? value.removed.filter((id: unknown) => typeof id === "string")
        : [],
    };
  } catch {
    return NO_CHANGES;
  }
}
