export function formatDateTime(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(value));
}

export function cleanEmployeeId(value: string) {
  return value.trim().replace(/\s+/g, "-").toUpperCase();
}
