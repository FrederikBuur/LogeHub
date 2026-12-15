// One-time setup, run manually by the owner (see infra/README.md):
// creates the resource group and the identity GitHub Actions logs in as via OIDC.
targetScope = 'subscription'

@description('Azure region for all resources.')
param location string = 'westeurope'

@description('Name of the production resource group.')
param resourceGroupName string = 'rg-logehub-prod'

@description('GitHub repository allowed to deploy, as owner/name.')
param githubRepository string = 'FrederikBuur/LogeHub'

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

@description('Set this as the AZURE_CLIENT_ID variable in GitHub.')
output azureClientId string = githubIdentity.outputs.clientId
