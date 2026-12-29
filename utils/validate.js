// Form values must be plain text or numbers. Anything else (such as an object
// holding a MongoDB operator) becomes an empty string and fails validation.
function text(value) {
  return typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '';
}

// Whole number of at least 1, or NaN
function positiveInt(value) {
  const cleaned = text(value);
  return /^\d{1,9}$/.test(cleaned) && Number(cleaned) >= 1 ? Number(cleaned) : NaN;
}

// "2026-01-31" -> Date, or null when it is not a real date
function date(value) {
  const cleaned = text(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(cleaned)) return null;
  const result = new Date(`${cleaned}T00:00:00Z`);
  return !Number.isNaN(result.getTime()) && result.toISOString().startsWith(cleaned) ? result : null;
}

const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
const isPhone = (value) => /^\d{10}$/.test(value);
const isStrongPassword = (value) => /^(?=.*\d)(?=.*[a-z])(?=.*[A-Z]).{8,72}$/.test(value);

module.exports = { text, positiveInt, date, isEmail, isPhone, isStrongPassword };
