import test from "node:test";
import assert from "node:assert/strict";
import { generateBudgetPlan, validateBudgetRequest, ValidationError } from "../src/lib/planning/budget-plan.ts";
import { getSampleProperties, getSampleUpgrades } from "../src/lib/fixtures/properties.ts";
import { GET } from "../src/app/api/properties/route.ts";
import { POST } from "../src/app/api/budget-plan/route.ts";

const propertyIds = ["maple-duplex", "riverside-condo", "garden-suite"];
const post = (body) => POST(new Request("http://localhost/api/budget-plan", { method: "POST", body, headers: { "Content-Type": "application/json" } }));

test("CAD 10,000 plan maximizes conservative annual uplift in the sample catalogue", () => {
  const plan = generateBudgetPlan({ budgetCents: 1000000, propertyIds });
  assert.equal(plan.totalCostCents, 930000);
  assert.equal(plan.unallocatedCents, 70000);
  assert.equal(plan.recommendations.reduce((sum, item) => sum + item.estimatedAnnualNetIncomeIncrease.lowCents, 0), 216000);
  assert.equal(plan.dataMode, "sample");
  assert.ok(plan.limitations.some((text) => text.includes("permission")));
});

test("highest ROI and largest annual cash gain select different all-in projects on the same budget", () => {
  const request = { budgetCents: 1000000, propertyIds };
  const roi = generateBudgetPlan({ ...request, objective: "highest-roi" });
  assert.deepEqual(roi.recommendations.map((item) => item.id), ["maple-weather-sealing"]);
  assert.equal(roi.recommendations[0].propertyName, "Maple Duplex");
  assert.equal(roi.recommendations[0].costs.laborCents, 60000);
  assert.equal(roi.totalCostCents, 145000);
  assert.equal(roi.unallocatedCents, 855000);
  assert.deepEqual(roi.estimatedAnnualNetIncomeIncrease, { lowCents: 36000, highCents: 60000 });
  assert.deepEqual(roi.estimatedAnnualReturnPercent, { low: 24.83, high: 41.38 });
  const income = generateBudgetPlan({ ...request, objective: "annual-income" });
  assert.deepEqual(income, generateBudgetPlan(request));
  assert.equal(income.estimatedAnnualNetIncomeIncrease.lowCents, 216000);
  assert.equal(income.estimatedAnnualReturnPercent.low, 23.23);
  const empty = generateBudgetPlan({ ...request, budgetCents: 1, objective: "highest-roi" });
  assert.equal(empty.estimatedAnnualReturnPercent, null);
  assert.deepEqual(empty.estimatedAnnualNetIncomeIncrease, { lowCents: 0, highCents: 0 });
});

test("budgets, cost totals, mutually exclusive work and estimate ranges stay consistent", () => {
  const options = getSampleUpgrades();
  for (const budgetCents of [1, 10000, 135000, 145000, 365000, 500000, 1000000, 100000000]) {
    const plan = generateBudgetPlan({ budgetCents, propertyIds });
    assert.ok(plan.totalCostCents <= budgetCents);
    assert.equal(plan.unallocatedCents + plan.totalCostCents, budgetCents);
    assert.equal(plan.totalCostCents, plan.recommendations.reduce((sum, item) => sum + item.costs.totalCents, 0));
    const groups = new Set();
    for (const item of plan.recommendations) {
      const { totalCents, ...components } = item.costs;
      assert.equal(Object.values(components).reduce((sum, value) => sum + value, 0), totalCents);
      const group = options.find((option) => option.id === item.id).group;
      assert.ok(!groups.has(group)); groups.add(group);
      assert.notEqual(item.propertyId, "garden-suite");
      assert.ok(item.estimatedAnnualReturnPercent.low <= item.estimatedAnnualReturnPercent.high);
      assert.ok(item.estimatedPaybackMonths.low <= item.estimatedPaybackMonths.high);
      assert.ok(Math.abs(item.estimatedAnnualReturnPercent.low - item.estimatedAnnualNetIncomeIncrease.lowCents / totalCents * 100) <= 0.0051);
      assert.ok(Math.abs(item.estimatedPaybackMonths.low - totalCents / item.estimatedAnnualNetIncomeIncrease.highCents * 12) <= 0.0051);
      assert.ok(Object.values(item.estimatedAnnualReturnPercent).every(Number.isFinite));
      assert.ok(Object.values(item.estimatedPaybackMonths).every(Number.isFinite));
      assert.ok(item.sources.every((source) => source.kind === "sample"));
    }
  }
});

test("insufficient budget and unverified sublet keep money unallocated", () => {
  for (const request of [{ budgetCents: 100, propertyIds }, { budgetCents: 1000000, propertyIds: ["garden-suite"] }]) {
    const plan = generateBudgetPlan(request);
    assert.deepEqual(plan.recommendations, []);
    assert.equal(plan.totalCostCents, 0);
    assert.equal(plan.unallocatedCents, request.budgetCents);
  }
});

test("an exact-budget upgrade fits and plan generation is deterministic", () => {
  const request = { budgetCents: 145000, propertyIds: ["maple-duplex"] };
  const plan = generateBudgetPlan(request);
  assert.equal(plan.unallocatedCents, 0);
  assert.deepEqual(plan.recommendations.map((item) => item.id), ["maple-weather-sealing"]);
  assert.deepEqual(plan, generateBudgetPlan(request));
});

test("cash flow uses conservative rent minus all cost ranges without mixing cents and dollars", () => {
  for (const property of getSampleProperties()) {
    assert.equal(property.estimatedMonthlyCashFlow.lowCents, property.estimatedMonthlyRent.lowCents - property.estimatedMonthlyOperatingCosts.highCents - property.estimatedMonthlyFinancingOrLeaseCost.highCents);
    assert.equal(property.estimatedMonthlyCashFlow.highCents, property.estimatedMonthlyRent.highCents - property.estimatedMonthlyOperatingCosts.lowCents - property.estimatedMonthlyFinancingOrLeaseCost.lowCents);
  }
  const first = getSampleProperties(); first[0].name = "changed";
  assert.equal(getSampleProperties()[0].name, "Maple Duplex");
});

test("runtime validation rejects malformed, ambiguous and unknown inputs", () => {
  for (const value of [null, [], {}, { budgetCents: "1000000", propertyIds }, { budgetCents: 200000, propertyIds, objective: "appreciation" },
    ...[0, -1, 1.5, NaN, Infinity, 100000001].map((budgetCents) => ({ budgetCents, propertyIds })),
    ...[[], ["unknown"], ["maple-duplex", "maple-duplex"], [1], Array(21).fill("maple-duplex")].map((ids) => ({ budgetCents: 1000000, propertyIds: ids })),
  ]) assert.throws(() => validateBudgetRequest(value), ValidationError);
});

test("properties and plan routes return actual typed sample results", async () => {
  const properties = GET();
  assert.equal(properties.status, 200);
  const data = await properties.json();
  assert.equal(data.data.properties.length, 3);
  assert.equal(data.data.dataMode, "sample");
  const response = await post(JSON.stringify({ budgetCents: 1000000, propertyIds }));
  assert.equal(response.status, 200);
  assert.deepEqual((await response.json()).data, generateBudgetPlan({ budgetCents: 1000000, propertyIds }));
});

test("HTTP validation returns safe errors for invalid JSON, oversized bodies and unknown IDs", async () => {
  for (const body of ["{", " ".repeat(16385), JSON.stringify({ budgetCents: 10000, propertyIds: ["unknown"] })]) {
    const response = await post(body);
    assert.equal(response.status, 400);
    const result = await response.json();
    assert.equal(result.ok, false);
    assert.equal(result.error.code, "VALIDATION_ERROR");
    assert.ok(!result.error.stack);
  }
});
