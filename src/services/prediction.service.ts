import MultivariateLinearRegression from 'ml-regression-multivariate-linear';

export interface SpendingDay {
  weekday: number;
  dayOfCycle: number;
  amount: number;
}

export type PredictionMethod = 'linear-regression' | 'average';

const minimumTrainingDays = 14;
const testDays = 7;

function features(day: SpendingDay) {
  const weekdays = [1, 2, 3, 4, 5, 6].map(function isWeekday(weekday) {
    return day.weekday === weekday ? 1 : 0;
  });
  return [...weekdays, day.dayOfCycle];
}

function average(history: SpendingDay[]) {
  if (history.length === 0) {
    return 0;
  }
  const total = history.reduce(function sum(result, day) {
    return result + day.amount;
  }, 0);
  return total / history.length;
}

function trainLinearRegression(history: SpendingDay[]) {
  const x = history.map(features);
  const y = history.map(function target(day) {
    return [day.amount];
  });
  const model = new MultivariateLinearRegression(x, y, { statistics: false });
  return function predict(day: SpendingDay) {
    return model.predict(features(day))[0];
  };
}

function meanAbsoluteError(days: SpendingDay[], predict: (day: SpendingDay) => number) {
  const total = days.reduce(function sum(result, day) {
    return result + Math.abs(predict(day) - day.amount);
  }, 0);
  return total / days.length;
}

function linearRegressionIsBetter(history: SpendingDay[]) {
  const train = history.slice(0, -testDays);
  const test = history.slice(-testDays);
  const regression = trainLinearRegression(train);
  const trainAverage = average(train);
  const regressionError = meanAbsoluteError(test, regression);
  const averageError = meanAbsoluteError(test, function predictAverage() {
    return trainAverage;
  });
  return regressionError <= averageError;
}

export const predictionService = {
  predict(history: SpendingDay[], futureDays: SpendingDay[]) {
    let method: PredictionMethod = 'average';
    let predict = function predictAverage(_day: SpendingDay) {
      return average(history);
    };

    if (history.length >= minimumTrainingDays + testDays && linearRegressionIsBetter(history)) {
      method = 'linear-regression';
      predict = trainLinearRegression(history);
    }

    const predictions = futureDays.map(function predictDay(day) {
      return Math.max(0, Math.round(predict(day)));
    });
    return { method, predictions };
  },
};
