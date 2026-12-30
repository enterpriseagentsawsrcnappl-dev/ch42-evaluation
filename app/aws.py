"""AWS adapters for the platform: versioned S3 datasets and CloudWatch score history.

Used only when EVAL_DATASET_SOURCE=s3 or EVAL_METRICS_SINK=cloudwatch. Unit tests never call AWS;
these adapters are listed as "not exercised" in the README. boto3 is imported lazily.
"""

from __future__ import annotations

from pathlib import Path
from typing import Any

from app.config import Settings


class S3DatasetSource:
    """Downloads suite JSON from an S3 prefix into a local cache directory. Versioning is enforced by the bucket."""

    def __init__(self, settings: Settings, cache_dir: Path) -> None:
        import boto3

        if not settings.s3_bucket:
            raise ValueError("EVAL_S3_BUCKET is required when EVAL_DATASET_SOURCE=s3")
        self._bucket = settings.s3_bucket
        self._prefix = settings.s3_prefix
        self._cache = cache_dir
        self._client = boto3.client("s3", region_name=settings.aws_region)

    def fetch(self) -> Path:
        self._cache.mkdir(parents=True, exist_ok=True)
        resp = self._client.list_objects_v2(Bucket=self._bucket, Prefix=self._prefix)
        for obj in resp.get("Contents", []):
            key = obj["Key"]
            if not key.endswith(".json"):
                continue
            body = self._client.get_object(Bucket=self._bucket, Key=key)["Body"].read()
            (self._cache / Path(key).name).write_bytes(body)
        return self._cache


class CloudWatchSink:
    """Publishes one data point per metric per run, dimensioned by template and version."""

    def __init__(self, settings: Settings) -> None:
        import boto3

        self._namespace = settings.cloudwatch_namespace
        self._client = boto3.client("cloudwatch", region_name=settings.aws_region)

    def publish(self, report: dict[str, Any]) -> None:
        dims = [{"Name": "Template", "Value": report["template"]},
                {"Name": "TemplateVersion", "Value": report["template_version"]}]
        data = [{"MetricName": f"score.{m}", "Value": float(v), "Unit": "None", "Dimensions": dims}
                for m, v in report["metrics"].items()]
        self._client.put_metric_data(Namespace=self._namespace, MetricData=data)
