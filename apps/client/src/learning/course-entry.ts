let entry: "selecting" | "confirmed" | undefined;

export function beginCourseSelection() {
  entry = "selecting";
}

export function finishCourseSelection() {
  if (!entry) return "/lessons";
  entry = "confirmed";
  return "/home";
}

export function consumeCourseConfirmation() {
  const confirmed = entry === "confirmed";
  if (confirmed) entry = undefined;
  return confirmed;
}

export function cancelCourseSelection() {
  entry = undefined;
}
