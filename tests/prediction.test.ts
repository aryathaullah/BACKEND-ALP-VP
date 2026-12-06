import { test } from 'node:test';
import assert from 'node:assert/strict';
import { predictionService, SpendingDay } from '../src/services/prediction.service';

function history(days: number) {
  const result: SpendingDay[] = [];
  for (let index = 0; index < days; index++) {
    const weekday = index % 7;
    result.push({ weekday, dayOfCycle: index % 30, amount: weekday === 6 ? 150000 : 60000 });
  }
  return result;
}

test('uses the average when there is not enough history', function averageForNewUsers() {
  const result = predictionService.predict(history(5), [{ weekday: 6, dayOfCycle: 5, amount: 0 }]);
  assert.equal(result.method, 'average');
});

test('linear regression learns that saturdays cost more', function learnsWeekdayPattern() {
  const result = predictionService.predict(history(60), [
    { weekday: 6, dayOfCycle: 10, amount: 0 },
    { weekday: 2, dayOfCycle: 10, amount: 0 },
  ]);
  assert.equal(result.method, 'linear-regression');
  assert.ok(result.predictions[0] > result.predictions[1]);
  assert.ok(Math.abs(result.predictions[0] - 150000) < 5000);
  assert.ok(Math.abs(result.predictions[1] - 60000) < 5000);
});

test('predictions are never negative', function noNegativePredictions() {
  const result = predictionService.predict([], [{ weekday: 1, dayOfCycle: 1, amount: 0 }]);
  assert.deepEqual(result.predictions, [0]);
});
