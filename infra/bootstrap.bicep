// One-time setup, run by hand by the subscription owner (see README.md, "Deployment").
// Creates the resource group, the identity GitHub Actions signs in as (OIDC, no stored secrets)
// and a budget alert that fires as soon as anything costs money.
targetScope = 'subscription'

@description('Azure region for the resource group and the API.')
param location string = 'northeurope'

@description('Name of the production resource group.')
param resourceGroupName string = 'rg-logehub-prod'

@description('GitHub repository allowed to deploy, as it appears in the OIDC subject claim: owner@ownerId/name@repoId. GitHub includes the immutable ids, which stay the same if the repository is renamed or recreated.')
param githubRepository string = 'FrederikBuur@15195666/LogeHub@1446098153'

@description('Email addresses that get the budget alert. Passed on the command line, never committed.')
param budgetAlertEmails array

@description('First day of the current month. Budgets must start on the first of a month.')
param budgetStartDate string = utcNow('yyyy-MM-01')

resource resourceGroup 'Microsoft.Resources/resourceGroups@2024-03-01' = {
  name: resourceGroupName
  location: location
}

module githubIdentity 'modules/github-identity.bicep' = {
  name: 'github-identity'
  scope: resourceGroup
  params: {
    location: location
    githubRepository: githubRepository
  }
}

module budget 'modules/budget.bicep' = {
  name: 'budget'
  scope: resourceGroup
  params: {
    alertEmails: budgetAlertEmails
    startDate: budgetStartDate
  }
}

@description('Set this as the AZURE_CLIENT_ID variable in GitHub.')
output azureClientId string = githubIdentity.outputs.clientId
