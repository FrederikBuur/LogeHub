# Infrastructure

All of production lives in one resource group, `rg-logehub-prod` (West Europe), on free tiers.

| File | Deployed by | Contents |
| --- | --- | --- |
| `bootstrap.bicep` | You, once | Resource group, managed identity `id-logehub-github`, federated credential for `main`, Contributor on the resource group |
| `main.bicep` | GitHub Actions, every push to `main` | Log Analytics (capped) + Application Insights, Container Apps environment + API, Static Web App (Free) |

## One-time setup

### 1. Bootstrap Azure (Azure CLI)

```powershell
az login
az account set --subscription d301bb6b-90c9-4f26-abfb-4de38b02dfe9

# Resource providers (once per subscription)
az provider register --namespace Microsoft.App
az provider register --namespace Microsoft.OperationalInsights
az provider register --namespace Microsoft.Insights
az provider register --namespace Microsoft.Web
az provider register --namespace Microsoft.ManagedIdentity

az deployment sub create --location westeurope --template-file infra/bootstrap.bicep --query properties.outputs
```

Note the `azureClientId` output.

### 2. GitHub repository settings

Settings → Secrets and variables → Actions.

Variables:

| Name | Value |
| --- | --- |
| `AZURE_CLIENT_ID` | `azureClientId` from step 1 |
| `AZURE_TENANT_ID` | `88256d27-1682-4e17-8a82-6d250cb72bc9` |
| `AZURE_SUBSCRIPTION_ID` | `d301bb6b-90c9-4f26-abfb-4de38b02dfe9` |
| `SUPABASE_URL` | `https://ydsprdqvgrbcvcxflhmr.supabase.co` |
| `SUPABASE_PUBLISHABLE_KEY` | the publishable key |

Secret:

| Name | Value |
| --- | --- |
| `DB_CONNECTION_STRING` | Supabase **session pooler** connection, in Npgsql key=value form (below) |

Supabase shows the pooler as a URI under Connect → Session pooler. Rewrite it as:

```text
Host=<pooler host>;Port=5432;Database=postgres;Username=postgres.ydsprdqvgrbcvcxflhmr;Password=<db password>;SSL Mode=Require
```

### 3. First deploy

1. Push to `main`. The run pushes the API image to GHCR, then **fails at "Deploy infrastructure"** because new GHCR packages are private.
2. On GitHub: your profile → Packages → `logehub/api` → Package settings → Change visibility → Public. The image contains no secrets.
3. Re-run the failed job.

### 4. After the first successful deploy

In Supabase → Authentication → URL Configuration, set **Site URL** to the web URL from the run summary and keep `http://localhost:5173` under Redirect URLs for local development.
