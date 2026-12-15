"use client";

import type { ComponentProps } from "react";

// <select> yang langsung mengirim form saat nilainya diganti (tanpa tombol tambahan).
export default function AutoSubmitSelect(props: ComponentProps<"select">) {
  return <select {...props} onChange={(event) => event.currentTarget.form?.requestSubmit()} />;
}
