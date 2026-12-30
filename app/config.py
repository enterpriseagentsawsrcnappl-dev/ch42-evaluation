"""Runtime settings, read from environment variables (12-factor)."""

from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

PROJECT_ROOT = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="EVAL_", extra="ignore")

    database_url: str | None = None          # None: in-memory score history (tests, local runs)
    datasets_dir: str = "evals/datasets"     # relative paths resolve against the project root
    default_seed: int = 20260101             # fixed seed: the same inputs give the same scores
    clearance: str = "internal"              # public | internal | restricted
    dataset_source: str = "local"            # "local" or "s3" (AWS adapter, not exercised in unit tests)
    s3_bucket: str | None = None
    s3_prefix: str = "evals/datasets/"
    metrics_sink: str = "none"               # "none" or "cloudwatch" (AWS adapter, not exercised in unit tests)
    cloudwatch_namespace: str = "AgentEvaluation"
    aws_region: str = "us-east-1"

    def datasets_path(self) -> Path:
        path = Path(self.datasets_dir)
        return path if path.is_absolute() else PROJECT_ROOT / path


@lru_cache
def get_settings() -> Settings:
    return Settings()
