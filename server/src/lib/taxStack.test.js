import assert from "node:assert/strict";
import test from "node:test";
import { classifyEthiopia } from "../data/ethiopiaTariff.js";
import { PERSONAS } from "./personas.js";
import { stackLandedCost } from "./taxStack.js";

const region = {
  countryCode: "ET",
  currency: "ETB",
  locale: "en-ET",
};

function identityConvert(amount, from, to) {
  if (from === to) return amount;
  if (to === "USD") return amount;
  if (to === "ETB") return Math.round(amount * 162 * 100) / 100;
  return amount;
}

function formatMoney(amount, currency) {
  return `${currency} ${amount}`;
}

test("Ethiopia classifies each product onto an HS duty band", () => {
  assert.equal(classifyEthiopia("iPhone 16 Pro").dutyRate, 0.2);
  assert.equal(classifyEthiopia("iPhone 16 Pro").hs, "8517.13");
  assert.equal(classifyEthiopia("Sony WH-1000XM5").hs, "8518.30");
  assert.equal(classifyEthiopia("65 inch OLED TV").dutyRate, 0.35);
  assert.equal(classifyEthiopia("MacBook Air M3").dutyRate, 0.2);
  assert.equal(classifyEthiopia("printed textbook").dutyRate, 0);
  assert.equal(classifyEthiopia("printed textbook").vatExempt, true);
});

test("Ethiopia importer stack is sequential, not a flat percent", () => {
  const stack = stackLandedCost({
    unitPrice: 200,
    currency: "USD",
    quantity: 1,
    persona: PERSONAS.importer,
    region,
    query: "Sony WH-1000XM5",
    storeDomain: "amazon.com",
    convert: identityConvert,
    formatMoney,
  });

  const cif = stack.cif_value;
  assert.equal(stack.quantity, 1);
  assert.ok(cif > 200);
  assert.equal(stack.tax_breakdown.duty.rate, 0.2);
  assert.ok(Math.abs(stack.tax_breakdown.duty.amount - cif * 0.2) < 1);

  const afterDuty = Math.round((cif + stack.tax_breakdown.duty.amount) * 100) / 100;
  assert.equal(stack.tax_breakdown.excise.amount, 0);
  assert.equal(stack.tax_breakdown.vat.rate, 0.15);
  assert.ok(Math.abs(stack.tax_breakdown.vat.amount - afterDuty * 0.15) < 1);

  const afterVat = Math.round((afterDuty + stack.tax_breakdown.vat.amount) * 100) / 100;
  assert.equal(stack.tax_breakdown.surtax.rate, 0.1);
  assert.ok(Math.abs(stack.tax_breakdown.surtax.amount - afterVat * 0.1) < 1);
  assert.equal(stack.tax_breakdown.withholding.rate, 0.03);
  assert.ok(Math.abs(stack.tax_breakdown.withholding.amount - cif * 0.03) < 1);

  const taxes =
    stack.tax_breakdown.duty.amount +
    stack.tax_breakdown.excise.amount +
    stack.tax_breakdown.vat.amount +
    stack.tax_breakdown.surtax.amount +
    stack.tax_breakdown.withholding.amount +
    (stack.tax_breakdown.scanning?.amount || 0);
  assert.ok(Math.abs(stack.landed_local - (cif + taxes)) < 3);
  assert.ok(stack.calculated_landed_cost > stack.original_price);
  assert.ok(stack.landed_etb > stack.landed_usd);
});

test("consumer personal import skips withholding; local listing skips the stack", () => {
  const imported = stackLandedCost({
    unitPrice: 200,
    currency: "USD",
    quantity: 1,
    persona: PERSONAS.consumer,
    region,
    query: "Sony WH-1000XM5",
    storeDomain: "amazon.com",
    convert: identityConvert,
    formatMoney,
  });
  assert.equal(imported.tax_breakdown.withholding.amount, 0);
  assert.equal(imported.origin, "import");

  const local = stackLandedCost({
    unitPrice: 200,
    currency: "ETB",
    quantity: 1,
    persona: PERSONAS.consumer,
    region,
    query: "Sony WH-1000XM5",
    storeDomain: "jumia.com.et",
    convert: identityConvert,
    formatMoney,
  });
  assert.equal(local.origin, "local");
  assert.equal(local.tax_breakdown.duty.amount, 0);
  assert.equal(local.tax_breakdown.vat.amount, 0);
  assert.ok(local.calculated_landed_cost >= 200);
});
