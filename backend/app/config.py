from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """
    Central place for all environment-driven config.
    Keeping this separate from database.py / main.py means every module
    imports one validated `settings` object instead of calling os.getenv
    scattered across the codebase.
    """

    database_url: str
    groq_api_key: str
    cors_origins: str = "http://localhost:5173"
    jwt_secret_key: str
    jwt_expire_minutes: int = 60 * 24 * 7  # 1 week

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


settings = Settings()
