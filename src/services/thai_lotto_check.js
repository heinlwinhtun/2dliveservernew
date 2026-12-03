// Prize amounts (THB) as published with the draw results (GLO / Thairath, 2026).
// If the government changes them, this is the only place to edit.
const AMOUNTS = {
  first_prize: 6_000_000,
  near_first_prize: 100_000,
  second_prize: 200_000,
  third_prize: 80_000,
  fourth_prize: 40_000,
  fifth_prize: 20_000,
  first_3_digits: 4_000,
  last_3_digits: 4_000,
  last_2_digits: 2_000,
};

// A ticket can win several prizes at once (e.g. a last-3 AND a last-2 prize); amounts add up.
exports.checkTicket = (number, prize) => {
  const hits = [];
  const add = (key) => hits.push({ prize: key, amount: AMOUNTS[key] });

  if (number === prize.first_prize) add("first_prize");
  for (const key of ["near_first_prize", "second_prize", "third_prize", "fourth_prize", "fifth_prize"]) {
    if (prize[key].includes(number)) add(key);
  }
  if (prize.first_3_digits.includes(number.slice(0, 3))) add("first_3_digits");
  if (prize.last_3_digits.includes(number.slice(-3))) add("last_3_digits");
  if (number.slice(-2) === prize.last_2_digits) add("last_2_digits");

  return { is_winner: hits.length > 0, total_amount: hits.reduce((s, h) => s + h.amount, 0), prizes: hits };
};

exports.AMOUNTS = AMOUNTS;
