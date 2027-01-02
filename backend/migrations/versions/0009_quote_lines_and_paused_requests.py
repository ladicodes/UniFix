"""Quotes line by line, a hoped-for price on requests, and paused requests

Revision ID: 0009
Revises: 0008
Create Date: 2027-01-02 09:30:00
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0009"
down_revision: str | None = "0008"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

OLD_TERMS = (
    "conversation_id", "service_request_id", "professional_id", "customer_id", "version", "title",
    "description", "labour_minor", "materials_minor", "total_minor", "currency", "completion_date",
    "payment_terms", "service_method", "milestones", "valid_until", "created_at",
)  # fmt: skip
NEW_TERMS = (*OLD_TERMS, "lines", "includes", "warranty_days", "note")


def _immutability(columns: tuple[str, ...]) -> str:
    """The trigger function from 0004, over these term columns."""
    old = ", ".join(f"OLD.{c}" for c in columns)
    new = ", ".join(f"NEW.{c}" for c in columns)
    return f"""
CREATE OR REPLACE FUNCTION unifix_quotes_terms_immutable() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        RAISE EXCEPTION 'quotes are never deleted' USING ERRCODE = 'restrict_violation';
    END IF;
    IF OLD.status <> 'PENDING' THEN
        RAISE EXCEPTION 'quote % is %, its row can no longer change', OLD.id, OLD.status
            USING ERRCODE = 'restrict_violation';
    END IF;
    IF ({old}) IS DISTINCT FROM ({new}) THEN
        RAISE EXCEPTION 'quote terms are immutable; send a new version instead'
            USING ERRCODE = 'restrict_violation';
    END IF;
    RETURN NEW;
END
$$;
"""


def _replace_check(table: str, name: str, condition: str) -> None:
    op.drop_constraint(op.f(f"ck_{table}_{name}"), table, type_="check")
    op.create_check_constraint(op.f(f"ck_{table}_{name}"), table, condition)


def upgrade() -> None:
    jsonb = postgresql.JSONB(astext_type=sa.Text())
    op.add_column("quotes", sa.Column("lines", jsonb, server_default="[]", nullable=False))
    op.add_column("quotes", sa.Column("includes", jsonb, server_default="[]", nullable=False))
    op.add_column("quotes", sa.Column("warranty_days", sa.Integer(), nullable=True))
    op.add_column("quotes", sa.Column("note", sa.String(length=1000), server_default="", nullable=False))
    op.create_check_constraint(op.f("ck_quotes_warranty_days_non_negative"), "quotes", "warranty_days >= 0")
    _replace_check(
        "quotes",
        "service_method_valid",
        "service_method IN ('CUSTOMER_TO_PRO', 'PRO_TO_CUSTOMER', 'EITHER', 'REMOTE', "
        "'COLLECT_AND_RETURN', 'WHILE_YOU_WAIT')",
    )
    op.execute(_immutability(NEW_TERMS))

    op.add_column("service_requests", sa.Column("estimate_minor", sa.BigInteger(), nullable=True))
    op.add_column("service_requests", sa.Column("estimate_currency", sa.String(length=3), nullable=True))
    for name, condition in (
        ("estimate_positive", "estimate_minor > 0"),
        ("estimate_currency_valid", "estimate_currency IN ('NGN', 'GHS')"),
        ("estimate_paired", "(estimate_minor IS NULL) = (estimate_currency IS NULL)"),
    ):
        op.create_check_constraint(op.f(f"ck_service_requests_{name}"), "service_requests", condition)
    _replace_check(
        "service_requests",
        "status_valid",
        "status IN ('OPEN', 'PAUSED', 'BOOKED', 'CANCELLED', 'EXPIRED')",
    )


def downgrade() -> None:
    op.execute("UPDATE service_requests SET status = 'OPEN' WHERE status = 'PAUSED'")
    _replace_check("service_requests", "status_valid", "status IN ('OPEN', 'BOOKED', 'CANCELLED', 'EXPIRED')")
    op.drop_column("service_requests", "estimate_currency")  # takes its checks with it
    op.drop_column("service_requests", "estimate_minor")

    # The old schema can't name the two new ways of working; agreements keep the exact words.
    op.execute("ALTER TABLE quotes DISABLE TRIGGER quotes_terms_immutable")
    op.execute(
        "UPDATE quotes SET service_method = 'EITHER' "
        "WHERE service_method IN ('COLLECT_AND_RETURN', 'WHILE_YOU_WAIT')"
    )
    op.execute("ALTER TABLE quotes ENABLE TRIGGER quotes_terms_immutable")
    _replace_check(
        "quotes",
        "service_method_valid",
        "service_method IN ('CUSTOMER_TO_PRO', 'PRO_TO_CUSTOMER', 'EITHER', 'REMOTE')",
    )
    op.execute(_immutability(OLD_TERMS))
    for column in ("note", "warranty_days", "includes", "lines"):
        op.drop_column("quotes", column)
