export const TOPIC_LABELS = {
  delivery: "Доставка",
  pricing: "Цены и стоимость",
  other: "Другое",
};

// What the manager sees for an API answer. A failed triage never keeps
// the previous draft on screen, so it cannot be sent by mistake.
export function viewFor(httpStatus, body) {
  if (httpStatus === 200 && body?.status === "ready") {
    return {
      kind: "ready",
      message: "",
      topic: TOPIC_LABELS[body.topic] ?? body.topic,
      draft: body.draft,
    };
  }
  if (httpStatus === 400 && body?.status === "invalid_input") {
    return { kind: "invalid", message: "Введите текст заявки.", topic: "", draft: "" };
  }
  return {
    kind: "manual",
    message: "Автоматически разобрать заявку не удалось. Определите тему и подготовьте ответ вручную.",
    topic: "",
    draft: "",
  };
}

export const PENDING_VIEW = { kind: "pending", message: "Разбираем заявку…", topic: "", draft: "" };
