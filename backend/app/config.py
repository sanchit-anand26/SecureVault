from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "SecureVault"
    database_url: str = "sqlite:///./securevault.db"
    secret_key: str = "change-me"
    token_expire_minutes: int = 30
    # Comma-separated list of allowed frontend origins.
    cors_origins: str = "http://localhost:3000"
    # Login throttling: max failed logins per IP inside the time window.
    login_max_failures: int = 10
    login_window_minutes: int = 15
    # Set ENABLE_DOCS=false in production to hide /docs, /redoc and /openapi.json.
    enable_docs: bool = True

    model_config = SettingsConfigDict(env_file=".env")


settings = Settings()
