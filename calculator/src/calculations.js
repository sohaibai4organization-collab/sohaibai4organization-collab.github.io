(function () {
  "use strict";

  function finite(value, label) {
    const number = Number(value);
    if (!Number.isFinite(number)) throw new Error(`${label} must be a valid number.`);
    return number;
  }

  function nonNegative(value, label) {
    const number = finite(value, label);
    if (number < 0) throw new Error(`${label} cannot be negative.`);
    return number;
  }

  function evaluateExpression(source, angleMode = "DEG") {
    const normalized = String(source)
      .replace(/[×·]/g, "*").replace(/[÷]/g, "/").replace(/[−–]/g, "-")
      .replace(/π/gi, "pi");
    const rawTokens = normalized.match(/(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?|[a-zA-Z]+|[()+\-*/^%!]/g);
    if (!rawTokens || rawTokens.join("") !== normalized.replace(/\s+/g, "")) {
      throw new Error("Check the expression and try again.");
    }
    const functions = {
      sin: (x) => Math.sin(x * angle),
      cos: (x) => Math.cos(x * angle),
      tan: (x) => {
        const radians = x * angle;
        if (Math.abs(Math.cos(radians)) < 1e-14) throw new Error("Tangent is undefined at this angle.");
        return Math.tan(radians);
      },
      asin: (x) => {
        if (x < -1 || x > 1) throw new Error("Inverse sine needs a value between −1 and 1.");
        return Math.asin(x) / angle;
      },
      acos: (x) => {
        if (x < -1 || x > 1) throw new Error("Inverse cosine needs a value between −1 and 1.");
        return Math.acos(x) / angle;
      },
      atan: (x) => Math.atan(x) / angle,
      sqrt: (x) => {
        if (x < 0) throw new Error("Square root needs a non-negative number.");
        return Math.sqrt(x);
      },
      cbrt: Math.cbrt,
      log: (x) => {
        if (x <= 0) throw new Error("Logarithm needs a number greater than zero.");
        return Math.log10(x);
      },
      ln: (x) => {
        if (x <= 0) throw new Error("Logarithm needs a number greater than zero.");
        return Math.log(x);
      },
      abs: Math.abs
    };
    const numericToken = /^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;
    const functionNames = new Set(Object.keys(functions));
    const isConstant = (token) => ["pi", "e"].includes(token?.toLowerCase());
    const isValueEnd = (token) => numericToken.test(token || "") || isConstant(token) || [")", "%", "!"].includes(token);
    const isValueStart = (token) => numericToken.test(token || "") || isConstant(token) || token === "(" || functionNames.has(token?.toLowerCase());
    const tokens = [];
    for (const token of rawTokens) {
      const previous = tokens.at(-1);
      if (isValueEnd(previous) && isValueStart(token) && !(functionNames.has(previous?.toLowerCase()) && token === "(")) {
        tokens.push("*");
      }
      tokens.push(token);
    }
    let position = 0;
    const peek = () => tokens[position];
    const take = () => tokens[position++];
    const angle = angleMode === "DEG" ? Math.PI / 180 : 1;
    function realPower(base, exponent) {
      if (base >= 0 || Number.isInteger(exponent)) return base ** exponent;
      for (let denominator = 1; denominator <= 1001; denominator += 2) {
        const numerator = Math.round(exponent * denominator);
        if (Math.abs(numerator / denominator - exponent) < 1e-12) {
          const magnitude = Math.abs(base) ** exponent;
          return Math.abs(numerator) % 2 ? -magnitude : magnitude;
        }
      }
      return NaN;
    }

    function expression() {
      let value = term();
      while (peek() === "+" || peek() === "-") {
        const operator = take(), right = term();
        const adjustedRight = right.percent ? value.value * right.value : right.value;
        value = {
          value: operator === "+" ? value.value + adjustedRight : value.value - adjustedRight,
          percent: false
        };
      }
      return value;
    }
    function term() {
      let value = unary();
      while (peek() === "*" || peek() === "/") {
        const operator = take(), right = unary();
        if (operator === "/" && right.value === 0) throw new Error("Cannot divide by zero.");
        value = {
          value: operator === "*" ? value.value * right.value : value.value / right.value,
          percent: false
        };
      }
      return value;
    }
    function unary() {
      if (peek() === "+") { take(); return unary(); }
      if (peek() === "-") { take(); const value = unary(); return { ...value, value: -value.value }; }
      return power();
    }
    function power() {
      const base = postfix();
      if (peek() === "^") {
        take();
        const exponent = unary();
        if (base.value === 0 && exponent.value < 0) throw new Error("Cannot divide by zero.");
        return { value: realPower(base.value, exponent.value), percent: false };
      }
      return base;
    }
    function postfix() {
      let value = primary();
      let percent = false;
      while (peek() === "%" || peek() === "!") {
        if (take() === "%") { value = { value: value.value / 100, percent: true }; percent = true; }
        else {
          if (value.value < 0 || !Number.isInteger(value.value) || value.value > 170) {
            throw new Error("Factorial needs a whole number from 0 to 170.");
          }
          let product = 1;
          for (let n = 2; n <= value.value; n++) product *= n;
          value = { value: product, percent: false };
          percent = false;
        }
      }
      return percent ? { ...value, percent: true } : value;
    }
    function primary() {
      if (peek() === "(") {
        take();
        const value = expression();
        if (take() !== ")") throw new Error("Add a closing parenthesis.");
        return value;
      }
      const token = take();
      if (!token) throw new Error("Enter a number or expression.");
      if (numericToken.test(token)) return { value: Number(token), percent: false };
      const name = token.toLowerCase();
      if (name === "pi") return { value: Math.PI, percent: false };
      if (name === "e") return { value: Math.E, percent: false };
      if (!functions[name]) throw new Error(`Unknown value: ${token}`);
      if (take() !== "(") throw new Error(`Use ${name}(value).`);
      const argument = expression();
      if (take() !== ")") throw new Error("Add a closing parenthesis.");
      return { value: functions[name](argument.value), percent: false };
    }

    const result = expression();
    if (position !== tokens.length || !Number.isFinite(result.value)) {
      throw new Error("That expression has no finite result.");
    }
    return result.value;
  }

  function discount({ price, first = 0, second = 0, tax = 0, reverse = false, paid }) {
    first = finite(first, "First discount");
    second = finite(second, "Second discount");
    tax = finite(tax, "Tax");
    if ([first, second, tax].some((n) => n < 0 || n > 100)) throw new Error("Rates must be between 0% and 100%.");
    const start = nonNegative(reverse ? paid : price, reverse ? "Final price" : "Original price");
    if (reverse) {
      const combinedRate = (1 - first / 100) * (1 - second / 100);
      if (combinedRate === 0) throw new Error("A 100% discount cannot be reversed.");
      const discounted = start / (1 + tax / 100);
      const original = discounted / combinedRate;
      const taxAmount = discounted * tax / 100;
      return { original, discounted, saved: original - discounted, taxAmount, total: start };
    }
    const afterDiscounts = start * (1 - first / 100) * (1 - second / 100);
    const taxAmount = afterDiscounts * tax / 100;
    return { original: start, discounted: afterDiscounts, saved: start - afterDiscounts, taxAmount, total: afterDiscounts + taxAmount };
  }

  function splitBill({ total, tip = 0, people, contributions = [] }) {
    total = nonNegative(total, "Bill total");
    tip = finite(tip, "Tip");
    people = finite(people, "Number of people");
    if (tip < 0 || tip > 100) throw new Error("Tip must be between 0% and 100%.");
    if (!Number.isInteger(people) || people < 1 || people > 100) throw new Error("Enter between 1 and 100 people.");
    const totalCents = Math.round(total * 100);
    total = totalCents / 100;
    const tipAmount = Math.round(totalCents * tip / 100) / 100;
    const grandTotalCents = totalCents + Math.round(tipAmount * 100);
    const grandTotal = grandTotalCents / 100;
    const share = grandTotal / people;
    const paid = Array.from({ length: people }, (_, i) => Math.round(nonNegative(contributions[i] || 0, "Contribution") * 100));
    const balances = paid.map((amount, index) => ({ index: index + 1, amount: Math.round(amount - grandTotalCents / people) / 100 }));
    const debtors = balances.filter((entry) => entry.amount < -0.01).map((entry) => ({ ...entry, amount: Math.abs(Math.round(entry.amount * 100)) }));
    const creditors = balances.filter((entry) => entry.amount > 0.01).map((entry) => ({ ...entry, amount: Math.round(entry.amount * 100) }));
    const settlements = [];
    let debtor = 0, creditor = 0;
    while (debtor < debtors.length && creditor < creditors.length) {
      const amount = Math.min(debtors[debtor].amount, creditors[creditor].amount);
      settlements.push({ from: debtors[debtor].index, to: creditors[creditor].index, amount: amount / 100 });
      debtors[debtor].amount -= amount;
      creditors[creditor].amount -= amount;
      if (debtors[debtor].amount < 1) debtor++;
      if (creditors[creditor].amount < 1) creditor++;
    }
    return {
      total, tipAmount, grandTotal, share, balances, settlements,
      remainingOwed: debtors.slice(debtor).filter((entry) => entry.amount >= 1).map((entry) => ({ ...entry, amount: entry.amount / 100 })),
      remainingCredit: creditors.slice(creditor).filter((entry) => entry.amount >= 1).map((entry) => ({ ...entry, amount: entry.amount / 100 }))
    };
  }

  function loan({ principal, annualRate, months, paidMonths = 0 }) {
    principal = nonNegative(principal, "Loan amount");
    annualRate = nonNegative(annualRate, "Annual interest rate");
    months = finite(months, "Loan term");
    paidMonths = finite(paidMonths, "Payments made");
    if (!Number.isInteger(months) || months < 1 || months > 1200) throw new Error("Loan term must be 1–1,200 months.");
    if (!Number.isInteger(paidMonths) || paidMonths < 0 || paidMonths > months) throw new Error("Payments made must be within the loan term.");
    const monthlyRate = annualRate / 1200;
    const payment = monthlyRate === 0
      ? principal / months
      : principal * monthlyRate / (1 - (1 + monthlyRate) ** -months);
    const total = payment * months;
    const balance = paidMonths === months ? 0 : paidMonths === 0 ? principal : monthlyRate === 0
      ? Math.max(0, principal - payment * paidMonths)
      : Math.max(0, principal * (1 + monthlyRate) ** paidMonths - payment * (((1 + monthlyRate) ** paidMonths - 1) / monthlyRate));
    return { payment, total, interest: total - principal, balance, paidMonths };
  }

  function tax({ price, rate, included = false }) {
    price = nonNegative(price, "Price");
    rate = finite(rate, "Tax rate");
    if (rate < 0 || rate > 1000) throw new Error("Tax rate must be between 0% and 1,000%.");
    const base = included ? price / (1 + rate / 100) : price;
    const taxAmount = included ? price - base : base * rate / 100;
    return { base, taxAmount, total: included ? price : base + taxAmount };
  }

  function percentage({ value, total, from, to }) {
    value = finite(value, "Value");
    total = finite(total, "Total");
    from = finite(from, "Starting value");
    to = finite(to, "Ending value");
    if (total === 0) throw new Error("Total cannot be zero.");
    return { share: value / total * 100, change: from === 0 ? null : (to - from) / Math.abs(from) * 100 };
  }

  function trip({ distance, efficiency, fuelPrice, people }) {
    distance = nonNegative(distance, "Distance");
    efficiency = finite(efficiency, "Fuel efficiency");
    fuelPrice = nonNegative(fuelPrice, "Fuel price");
    people = finite(people, "Passengers");
    if (efficiency <= 0) throw new Error("Fuel efficiency must be greater than zero.");
    if (!Number.isInteger(people) || people < 1) throw new Error("Enter at least one passenger.");
    const fuel = distance / efficiency;
    const cost = fuel * fuelPrice;
    return { fuel, cost, each: cost / people };
  }

  const DAY = 86400000;
  function parseDate(value, label) {
    const date = new Date(`${value}T00:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "") || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
      throw new Error(`${label} must be a valid date.`);
    }
    return date;
  }
  function dateTools({ start, end, days = 0, birthDate, asOf }) {
    const result = {};
    if (start && end) result.daysBetween = Math.round((parseDate(end, "End date") - parseDate(start, "Start date")) / DAY);
    if (start && end) {
      const startDate = parseDate(start, "Start date");
      const endDate = parseDate(end, "End date");
      const cursor = new Date(Math.min(startDate.getTime(), endDate.getTime()));
      const finish = Math.max(startDate.getTime(), endDate.getTime());
      let working = 0;
      while (cursor.getTime() <= finish) {
        const weekday = cursor.getUTCDay();
        if (weekday !== 0 && weekday !== 6) working++;
        cursor.setUTCDate(cursor.getUTCDate() + 1);
      }
      result.workingDays = working;
    }
    if (start && days !== "") {
      const amount = finite(days, "Days to add");
      if (!Number.isInteger(amount)) throw new Error("Days to add must be a whole number.");
      const date = parseDate(start, "Start date");
      date.setUTCDate(date.getUTCDate() + amount);
      result.addedDate = date.toISOString().slice(0, 10);
    }
    if (birthDate && asOf) {
      const birth = parseDate(birthDate, "Birth date");
      const today = parseDate(asOf, "As-of date");
      if (today < birth) return result;
      const monthLength = (year, month) => new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
      const anniversaryDay = (year) => birth.getUTCMonth() === 1 && birth.getUTCDate() === 29 && monthLength(year, 1) < 29
        ? 1
        : birth.getUTCDate();
      const anniversaryMonth = (year) => birth.getUTCMonth() === 1 && birth.getUTCDate() === 29 && monthLength(year, 1) < 29
        ? 2
        : birth.getUTCMonth();
      let years = today.getUTCFullYear() - birth.getUTCFullYear();
      const birthdayThisYear = Date.UTC(today.getUTCFullYear(), anniversaryMonth(today.getUTCFullYear()), anniversaryDay(today.getUTCFullYear()));
      if (today.getTime() < birthdayThisYear) years--;
      const anniversaryYear = birth.getUTCFullYear() + years;
      const anniversary = new Date(Date.UTC(anniversaryYear, anniversaryMonth(anniversaryYear), anniversaryDay(anniversaryYear)));
      let months = (today.getUTCFullYear() - anniversary.getUTCFullYear()) * 12 + today.getUTCMonth() - anniversary.getUTCMonth();
      const candidateDate = (offset) => {
        const monthIndex = anniversary.getUTCMonth() + offset;
        const year = anniversary.getUTCFullYear() + Math.floor(monthIndex / 12);
        const month = ((monthIndex % 12) + 12) % 12;
        return new Date(Date.UTC(year, month, Math.min(anniversary.getUTCDate(), monthLength(year, month))));
      };
      if (candidateDate(months) > today) months--;
      if (months >= 12) months = 11;
      const lastBirthday = candidateDate(months);
      const dayCount = Math.round((today.getTime() - lastBirthday.getTime()) / DAY);
      result.age = { years, months, days: dayCount };
    }
    return result;
  }

  const unitGroups = {
    length: { m: 1, km: 1000, cm: 0.01, mm: 0.001, mi: 1609.344, yd: 0.9144, ft: 0.3048, in: 0.0254 },
    area: { "m²": 1, "km²": 1e6, "ft²": 0.09290304, acre: 4046.8564224, hectare: 10000, marla: 25.29285216, kanal: 505.8570432, "sq ft": 0.09290304 },
    weight: { kg: 1, g: 0.001, mg: 1e-6, lb: 0.45359237, oz: 0.028349523125, tola: 0.0116638038, seer: 0.933104304, maund: 37.32417216 },
    volume: { L: 1, mL: 0.001, "m³": 1000, "US gal": 3.785411784, "UK gal": 4.54609 },
    speed: { "m/s": 1, "km/h": 1 / 3.6, mph: 0.44704, knot: 0.514444 },
    time: { sec: 1, min: 60, hr: 3600, day: 86400 },
    storage: { B: 1, KB: 1000, MB: 1e6, GB: 1e9, TB: 1e12, KiB: 1024, MiB: 1048576, GiB: 1073741824 },
    currency: { "PKR (rate)": 1, "USD (rate)": 1, "EUR (rate)": 1, "GBP (rate)": 1 }
  };
  function convert({ value, category, from, to, exchangeRate = 1 }) {
    value = finite(value, "Value");
    if (category === "temperature") {
      let celsius;
      if (from === "C") celsius = value;
      else if (from === "F") celsius = (value - 32) * 5 / 9;
      else if (from === "K") celsius = value - 273.15;
      else throw new Error("Choose a supported temperature unit.");
      const output = to === "C" ? celsius : to === "F" ? celsius * 9 / 5 + 32 : to === "K" ? celsius + 273.15 : NaN;
      return { value: output, note: "Temperature converted using the standard scale." };
    }
    if (category === "currency") {
      if (from === to) return { value, note: `${from} to ${to} is the same currency; no conversion applied.` };
      exchangeRate = finite(exchangeRate, "Exchange rate");
      if (exchangeRate <= 0) throw new Error("Exchange rate must be greater than zero.");
      return { value: value * exchangeRate, note: `Using your manual rate: 1 ${from} = ${exchangeRate} ${to}.` };
    }
    const units = unitGroups[category];
    if (!units || !units[from] || !units[to]) throw new Error("Choose a supported unit.");
    return { value: value * units[from] / units[to], note: `${value} ${from} converted to ${to}.` };
  }

  function business({ cost, price, fixed = 0, variable = 0, breakEvenPrice = 0, quantity = 1 }) {
    cost = nonNegative(cost, "Cost");
    price = nonNegative(price, "Selling price");
    fixed = nonNegative(fixed, "Fixed costs");
    variable = nonNegative(variable, "Variable cost per unit");
    breakEvenPrice = nonNegative(breakEvenPrice, "Break-even selling price");
    quantity = finite(quantity, "Units sold");
    if (!Number.isInteger(quantity) || quantity < 0) throw new Error("Units sold must be a whole number.");
    if (price === 0 && cost > 0) throw new Error("Selling price must be greater than zero.");
    const profit = price - cost;
    return {
      profit,
      revenue: price * quantity,
      totalProfit: profit * quantity - fixed,
      margin: price === 0 ? 0 : profit / price * 100,
      markup: cost === 0 ? null : profit / cost * 100,
      breakEvenUnits: breakEvenPrice > variable ? Math.ceil(fixed / (breakEvenPrice - variable)) : null
    };
  }

  function naturalLanguage(text, angleMode) {
    const input = String(text).trim().replace(/,/g, "");
    let     match = input.match(/(?:what\s+is\s+)?(-?\d+(?:\.\d+)?)\s*%\s*(?:of)\s*(-?\d+(?:\.\d+)?)/i);
    if (match) {
      const percent = Number(match[1]), base = Number(match[2]), result = percent / 100 * base;
      return { result, formula: `${percent}% of ${base} = ${percent}/100 × ${base}`, explanation: `${percent}% means ${percent / 100}; multiply it by ${base}.` };
    }
    match = input.match(/(?:bought|buy|purchase(?:d)?)\D{0,30}(\d+(?:\.\d+)?)\D{0,60}(?:sold|sell)\D{0,20}(\d+(?:\.\d+)?)/i);
    if (match) {
      const cost = Number(match[1]), price = Number(match[2]), profit = price - cost;
      return { result: profit, formula: `Profit = ${price} − ${cost}`, explanation: `${profit >= 0 ? "Profit" : "Loss"}: ${profit}. ${cost ? `${Math.abs(profit / cost * 100).toFixed(2)}% of the purchase cost.` : ""}` };
    }
    match = input.match(/(?:paid|paying)\D{0,20}(\d+(?:\.\d+)?)\D{0,40}(\d+(?:\.\d+)?)\s*%\s*(?:off|discount)/i);
    if (match) {
      const paid = Number(match[1]), rate = Number(match[2]);
      if (rate >= 100) throw new Error("A 100% discount cannot be reversed.");
      const original = paid / (1 - rate / 100);
      return { result: original, formula: `Original price = ${paid} ÷ (1 − ${rate}/100)`, explanation: `You paid ${100 - rate}% of the original price.` };
    }
    match = input.match(/(\d+(?:\.\d+)?)\s*(?:PKR|rupees?|rs\.?)?\s+(?:with|at)\s+(\d+(?:\.\d+)?)\s*%\s*(?:off|discount)/i);
    if (match) {
      const price = Number(match[1]), rate = Number(match[2]);
      if (rate < 0 || rate > 100) throw new Error("Discount must be between 0% and 100%.");
      const result = price * (1 - rate / 100);
      return { result, formula: `Sale price = ${price} × (1 − ${rate}/100)`, explanation: `You save ${price - result} (${rate}%) from the original price.` };
    }
    try {
      const result = evaluateExpression(input, angleMode);
      return { result, formula: input, explanation: "Evaluated using standard order of operations." };
    } catch (error) {
      throw new Error("Try a phrase like “20% of 8500”, “paid 3000 after 25% discount”, “bought for 5000 and sold for 6500”, or a math expression.");
    }
  }

  const api = { evaluateExpression, discount, splitBill, loan, tax, percentage, trip, dateTools, convert, business, naturalLanguage, unitGroups };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.SohaibMath = api;
})();
