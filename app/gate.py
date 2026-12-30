"""Quality gate CLI. Exit codes: 0 every suite meets its gate; 1 a suite is below its gate
(this fails the build); 2 a suite file is malformed (nothing was run).

    python -m app.gate                      # local datasets, default seed
    python -m app.gate --datasets DIR --seed 7 --clearance internal
"""

from __future__ import annotations

import argparse
import json
import sys
from collections.abc import Sequence
from pathlib import Path

from app.agent import default_templates
from app.config import Settings, get_settings
from app.harness import evaluate
from app.store import build_store
from app.suites import SuiteValidationError, load_suites


def resolve_datasets(settings: Settings) -> Path:
    if settings.dataset_source == "s3":  # pragma: no cover - needs AWS credentials
        from app.aws import S3DatasetSource

        return S3DatasetSource(settings, Path(".cache/datasets")).fetch()
    return settings.datasets_path()


def main(argv: Sequence[str] | None = None) -> int:
    settings = get_settings()
    parser = argparse.ArgumentParser(description="Golden-set quality gate for agent templates.")
    parser.add_argument("--datasets", type=Path, default=None, help="directory of suite JSON files")
    parser.add_argument("--seed", type=int, default=settings.default_seed)
    parser.add_argument("--clearance", default=settings.clearance)
    args = parser.parse_args(argv)

    templates = default_templates()
    directory = args.datasets or resolve_datasets(settings)
    try:
        suites = load_suites(directory, templates.keys())
    except SuiteValidationError as exc:
        for error in exc.errors:
            print(f"INVALID {error}", file=sys.stderr)
        return 2

    store = build_store(settings.database_url)
    failed: list[str] = []
    for name in sorted(suites):
        report = evaluate(name, datasets_dir=directory, templates=templates, seed=args.seed,
                          clearance=args.clearance, store=store, requested_by="gate")
        if settings.metrics_sink == "cloudwatch":  # pragma: no cover - needs AWS credentials
            from app.aws import CloudWatchSink

            CloudWatchSink(settings).publish(report)
        status = "PASS" if report["gate_passed"] else "FAIL"
        print(f"{status} {name} template={report['template']}@{report['template_version']} "
              f"cases={report['cases_passed']}/{report['cases_total']} "
              f"failed_metrics={','.join(report['failed_metrics']) or '-'} run_id={report['run_id']}")
        print(json.dumps(report["metrics"], sort_keys=True))
        if not report["gate_passed"]:
            failed.append(name)

    if failed:
        print(f"GATE FAILED: {', '.join(failed)}", file=sys.stderr)
        return 1
    print("GATE PASSED")
    return 0


if __name__ == "__main__":  # pragma: no cover
    sys.exit(main())
