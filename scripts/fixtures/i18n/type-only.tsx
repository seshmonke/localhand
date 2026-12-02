// Type positions are not runtime copy; only the value below must be reported.
type Status = "Тип статуса";

interface Meta {
  title: "Заголовок типа";
}

const runtimeValue = "Текст в значении";

export { runtimeValue };
export type { Meta, Status };
