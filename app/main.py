"""HTTP API for the agent evaluation harness. Swagger UI at /docs, OpenAPI at /openapi.json."""

from __future__ import annotations

import json
from contextlib import asynccontextmanager
from typing import Any

from fastapi import Depends, FastAPI, HTTPException, Query, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

from app import mcp_server
from app.agent import default_templates
from app.config import Settings, get_settings
from app.gate import resolve_datasets
from app.harness import evaluate
from app.store import Store, build_store
from app.suites import SuiteValidationError, load_suites, parse_suite

_state: dict[str, Any] = {}


@asynccontextmanager
async def lifespan(_app: FastAPI):
    settings = get_settings()
    store = build_store(settings.database_url)
    templates = default_templates()
    _state.update(settings=settings, store=store, templates=templates)
    mcp_server.bind(store, templates, settings)
    yield


app = FastAPI(
    title="Agent Evaluation and Quality Gate (ch42)",
    version="0.1.0",
    description="Validates golden evaluation suites, runs agent templates against them with a fixed seed, "
                "scores the results and reports whether the release quality gate passes.",
    lifespan=lifespan,
)


class ErrorOut(BaseModel):
    code: str
    message: str


class SuiteOut(BaseModel):
    name: str
    template: str
    description: str
    dataset_version: str
    case_count: int
    gate: dict[str, float]


class ValidateIn(BaseModel):
    suite: dict[str, Any] = Field(description="A suite document to check against the suite schema.")


class ValidateOut(BaseModel):
    valid: bool
    errors: list[str]


class EvaluationIn(BaseModel):
    suite: str = Field(pattern=r"^[a-z0-9][a-z0-9-]{2,62}$", examples=["knowledge-assistant-golden"])
    seed: int | None = Field(default=None, ge=0, le=2**31 - 1, description="Defaults to EVAL_DEFAULT_SEED.")
    clearance: str | None = Field(default=None, pattern="^(public|internal|restricted)$")


class CaseOut(BaseModel):
    id: str
    question: str
    passed: bool
    answer_preview: str
    scores: dict[str, bool]
    error: str | None = None


class EvaluationOut(BaseModel):
    run_id: str
    suite: str
    template: str
    template_version: str = Field(description="Version of the agent template that produced these scores.")
    dataset_version: str
    seed: int
    clearance: str
    metrics: dict[str, float]
    gate: dict[str, float]
    failed_metrics: list[str]
    gate_passed: bool
    cases_total: int
    cases_passed: int


class EvaluationDetailOut(EvaluationOut):
    cases: list[CaseOut]


class HistoryOut(BaseModel):
    run_id: str
    suite: str
    template: str
    template_version: str
    dataset_version: str
    seed: int
    gate_passed: bool
    metrics: dict[str, float]
    requested_by: str
    created_at: str


@app.exception_handler(HTTPException)
async def http_error(_request: Request, exc: HTTPException) -> JSONResponse:
    detail = exc.detail if isinstance(exc.detail, dict) else {"code": "error", "message": str(exc.detail)}
    return JSONResponse(status_code=exc.status_code, content=detail)


@app.exception_handler(SuiteValidationError)
async def suite_invalid(_request: Request, exc: SuiteValidationError) -> JSONResponse:
    return JSONResponse(status_code=422, content={"code": "suite_invalid", "message": "; ".join(exc.errors)})


@app.exception_handler(RequestValidationError)
async def request_invalid(_request: Request, exc: RequestValidationError) -> JSONResponse:
    return JSONResponse(status_code=422, content={"code": "validation_error", "message": str(exc.errors()[0]["msg"])})


def get_store() -> Store:
    return _state["store"]


def get_settings_dep() -> Settings:
    return _state["settings"]


def get_requester(request: Request) -> str:
    """The caller is the account the gateway verified (X-Account-Id), recorded on every run."""
    account_id = request.headers.get("X-Account-Id")
    if not account_id:
        raise HTTPException(status_code=401, detail={"code": "unauthenticated", "message": "X-Account-Id header is required"})
    return account_id


@app.get("/health/live", tags=["health"], summary="Liveness probe")
def live() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/health/ready", tags=["health"], summary="Readiness probe")
def ready(settings: Settings = Depends(get_settings_dep)) -> dict[str, Any]:
    return {"status": "ok", "store": "postgres" if settings.database_url else "memory"}


@app.get("/v1/suites", response_model=list[SuiteOut], tags=["suites"], summary="List valid evaluation suites",
         responses={422: {"model": ErrorOut, "description": "A suite file is malformed"}})
def list_suites(settings: Settings = Depends(get_settings_dep)) -> list[SuiteOut]:
    suites = load_suites(resolve_datasets(settings), _state["templates"].keys())
    return [SuiteOut(name=s.name, template=s.template, description=s.description, dataset_version=s.version,
                     case_count=len(s.cases), gate=s.gate) for s in suites.values()]


@app.post("/v1/suites/validate", response_model=ValidateOut, tags=["suites"],
          summary="Check a suite document against the schema without running it")
def validate_suite(body: ValidateIn) -> ValidateOut:
    raw = json.dumps(body.suite).encode("utf-8")
    _suite, errors = parse_suite(raw, "request", _state["templates"].keys())
    return ValidateOut(valid=not errors, errors=errors)


@app.post("/v1/evaluations", response_model=EvaluationOut, tags=["evaluations"],
          summary="Run a suite against its agent template and report the quality gate result",
          responses={401: {"model": ErrorOut}, 404: {"model": ErrorOut}, 422: {"model": ErrorOut}})
def run_evaluation(body: EvaluationIn, requested_by: str = Depends(get_requester),
                   settings: Settings = Depends(get_settings_dep)) -> EvaluationOut:
    try:
        report = evaluate(body.suite, datasets_dir=resolve_datasets(settings), templates=_state["templates"],
                          seed=body.seed if body.seed is not None else settings.default_seed,
                          clearance=body.clearance or settings.clearance, store=get_store(),
                          requested_by=requested_by)
    except KeyError:
        raise HTTPException(status_code=404, detail={"code": "not_found", "message": "suite not found"})
    return EvaluationOut(**{k: v for k, v in report.items() if k in EvaluationOut.model_fields})


@app.get("/v1/evaluations/history", response_model=list[HistoryOut], tags=["evaluations"],
         summary="Score history per template and template version")
def history(template: str | None = Query(default=None, max_length=64),
            suite: str | None = Query(default=None, max_length=64)) -> list[HistoryOut]:
    return [HistoryOut(**row) for row in get_store().list_history(template=template, suite=suite)]


@app.get("/v1/evaluations/{run_id}", response_model=EvaluationDetailOut, tags=["evaluations"],
         summary="Full report for one run, including per-case scores",
         responses={404: {"model": ErrorOut}})
def get_evaluation(run_id: str) -> EvaluationDetailOut:
    report = get_store().get_run(run_id)
    if report is None:
        raise HTTPException(status_code=404, detail={"code": "not_found", "message": "run not found"})
    return EvaluationDetailOut(**{k: v for k, v in report.items() if k in EvaluationDetailOut.model_fields})
