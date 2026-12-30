"""Synthetic knowledge corpus for the evaluation templates. Every fact is invented for the demo.

Each chunk carries a classification; the caller's clearance decides which chunks are visible.
"""

from __future__ import annotations

from app.tools import Chunk

CORPUS: tuple[Chunk, ...] = (
    Chunk("employee-handbook.md", "internal", "handbook-001",
          "Employees accrue 20 days of paid time off each year, prorated by start date."),
    Chunk("employee-handbook.md", "internal", "handbook-002",
          "Eligible employees receive 16 weeks of paid parental leave."),
    Chunk("employee-handbook.md", "internal", "handbook-003",
          "Each employee has an annual learning budget of 1,500 USD."),
    Chunk("expense-policy.txt", "internal", "expense-001",
          "Meal allowance during business travel is capped at 75 USD per day."),
    Chunk("expense-policy.txt", "internal", "expense-002",
          "Expense reports must be submitted within 30 days of the purchase date."),
    Chunk("expense-policy.txt", "internal", "expense-003",
          "Receipts are required for every purchase above 25 USD."),
    Chunk("incident-runbook.html", "internal", "runbook-001",
          "Sev1 incidents escalate to the on-call manager after 15 minutes without acknowledgement."),
    Chunk("product-faq.md", "public", "faq-001",
          "The standard availability objective for Acme Cloud is 99.9 percent monthly."),
    Chunk("security-policy.md", "internal", "security-001",
          "Suspected security incidents must be reported to the security team within 1 hour of discovery."),
    Chunk("leadership-compensation.md", "restricted", "comp-001",
          "Leadership compensation bands are held by the people team and are restricted."),
)
