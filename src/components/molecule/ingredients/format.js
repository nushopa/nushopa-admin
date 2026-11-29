export const naira = (value) =>
  `₦${Number(value || 0).toLocaleString("en-NG")}`;

export const MAX_QTY = 99;
