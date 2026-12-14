export const formatPKR = (value) =>
  new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

export const formatPKRPrecise = (value) =>
  new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

export const formatNumber = (value) =>
  new Intl.NumberFormat("en-PK", { maximumFractionDigits: 0 }).format(
    Number(value) || 0,
  );

export const todayISO = () => new Date().toISOString().slice(0, 10);

export const monthLabel = (month) => {
  if (!month || month === "all") return "All Months";
  const [year, monthNumber] = month.split("-");
  return new Intl.DateTimeFormat("en-PK", {
    month: "long",
    year: "numeric",
  }).format(new Date(Number(year), Number(monthNumber) - 1, 1));
};

export const formatCompactPKR = (value) =>
  new Intl.NumberFormat("en-PK", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(Number(value) || 0);