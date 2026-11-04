# Build context: repository root (docker build -f src/Api/Dockerfile .)
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /repo
COPY global.json Directory.Build.props Directory.Packages.props .editorconfig ./
COPY src/Domain/LogeHub.Domain.csproj src/Domain/
COPY src/Application/LogeHub.Application.csproj src/Application/
COPY src/Infrastructure/LogeHub.Infrastructure.csproj src/Infrastructure/
COPY src/Api/LogeHub.Api.csproj src/Api/
RUN dotnet restore src/Api/LogeHub.Api.csproj
COPY src/ src/
RUN dotnet publish src/Api/LogeHub.Api.csproj -c Release -o /app --no-restore -p:OpenApiGenerateDocuments=false

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
COPY --from=build /app .
USER $APP_UID
ENV ASPNETCORE_HTTP_PORTS=8080
EXPOSE 8080
ENTRYPOINT ["dotnet", "LogeHub.Api.dll"]
