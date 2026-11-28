from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "SecureVault"
    database_url: str = "sqlite:///./securevault.db"

    model_config = SettingsConfigDict(env_file=".env")


settings = Settings()
