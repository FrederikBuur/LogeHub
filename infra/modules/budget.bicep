// Budget on the resource group. Everything is meant to be free, so the alert fires
// as soon as actual cost reaches 1% of a budget of 1 (in the billing currency).
param alertEmails array
param startDate string

resource budget 'Microsoft.Consumption/budgets@2023-11-01' = {
  name: 'budget-logehub'
  properties: {
    category: 'Cost'
    amount: 1
    timeGrain: 'Monthly'
    timePeriod: {
      startDate: startDate
    }
    notifications: {
      anyCost: {
        enabled: true
        operator: 'GreaterThan'
        threshold: 1
        thresholdType: 'Actual'
        contactEmails: alertEmails
      }
    }
  }
}
