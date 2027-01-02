"""Prices line by line, comparing offers, pausing, asking one person, and marking a job completed."""

from __future__ import annotations

import json
from typing import Any

import httpx
import pytest
from sqlalchemy import text
from sqlalchemy.exc import DBAPIError

from app.core.clock import FrozenClock
from app.core.container import Services
from app.modules.payments.reconciler import Reconciler
from tests.chain import FakeChain
from tests.support import (
    API,
    Account,
    RecordingEmailSender,
    booking,
    campus_id,
    category_id,
    chain_action,
    create_admin_account,
    fund,
    make_deal,
    open_conversation,
    quote_payload,
    register,
    register_professional,
    relogin,
    sign,
    verify_email,
)

WASHER: dict[str, Any] = {
    "title": "Washing machine won't drain",
    "labour_minor": 900_000,
    "materials_minor": 1_500_000,
    "lines": [
        {"name": "Drain pump", "amount_minor": 1_500_000, "kind": "PART"},
        {"name": "Coming to you", "amount_minor": 200_000, "kind": "WORK"},
        {"name": "Fitting and a test wash", "amount_minor": 700_000, "kind": "WORK"},
    ],
    "includes": ["New part covered for 60 days", "A full test wash before I leave"],
    "warranty_days": 60,
    "note": "I have the pump with me.",
    "service_method": "WHILE_YOU_WAIT",
}


async def _pro(
    client: httpx.AsyncClient, outbox: RecordingEmailSender, name: str = "Tunde Bakare", **profile: Any
) -> tuple[Account, str]:
    account, professional_id = await register_professional(client, name=name, **profile)
    await verify_email(client, outbox, account)
    return account, professional_id


async def _request(client: httpx.AsyncClient, customer: Account, **overrides: Any) -> dict[str, Any]:
    body = {
        "category_id": await category_id(client, "phone-repair"),
        "title": "Cracked iPhone 13 screen",
        "description": "Dropped it this morning; touch still works.",
        **overrides,
    }
    response = await client.post(f"{API}/service-requests", json=body, headers=customer.headers)
    assert response.status_code == 201, response.text
    return dict(response.json())


async def _respond(client: httpx.AsyncClient, pro: Account, request: dict[str, Any]) -> httpx.Response:
    return await client.post(
        f"{API}/service-requests/{request['id']}/respond",
        json={"message": "I can fix it"},
        headers=pro.headers,
    )


async def _offer(
    client: httpx.AsyncClient, pro: Account, request: dict[str, Any], **quote: Any
) -> dict[str, Any]:
    conversation = (await _respond(client, pro, request)).json()
    response = await client.post(
        f"{API}/quotes", json=quote_payload(conversation["id"], **quote), headers=pro.headers
    )
    assert response.status_code == 201, response.text
    return dict(response.json())


async def _act(client: httpx.AsyncClient, who: Account, request: dict[str, Any], what: str) -> httpx.Response:
    return await client.post(f"{API}/service-requests/{request['id']}/{what}", headers=who.headers)


async def _feed(client: httpx.AsyncClient, pro: Account) -> list[str]:
    items = (await client.get(f"{API}/service-requests/feed", headers=pro.headers)).json()
    return [item["id"] for item in items]


# ---------------------------------------------------------------- prices line by line


async def test_lines_reach_the_customer_and_are_locked_by_accepting(
    client: httpx.AsyncClient, seeded: Services, email_outbox: RecordingEmailSender
) -> None:
    pro, professional_id = await _pro(client, email_outbox)
    customer = await register(client)
    conversation_id = await open_conversation(client, customer, professional_id)
    sent = await client.post(
        f"{API}/quotes", json=quote_payload(conversation_id, **WASHER), headers=pro.headers
    )
    assert sent.status_code == 201, sent.text
    detail = (await client.get(f"{API}/conversations/{conversation_id}", headers=customer.headers)).json()
    seen = detail["quotes"][0]
    for field in ("lines", "includes", "warranty_days", "note", "service_method"):
        assert seen[field] == WASHER[field], field
    assert seen["total_minor"] == sum(line["amount_minor"] for line in WASHER["lines"]) == 2_400_000

    async with seeded.engine.connect() as connection:
        for change in ("lines = '[]'", "includes = '[]'", "warranty_days = NULL", "note = ''"):
            with pytest.raises(DBAPIError, match="immutable"):
                await connection.execute(text(f"UPDATE quotes SET {change}"))  # noqa: S608
            await connection.rollback()

    accepted = await client.post(f"{API}/quotes/{seen['id']}/accept", json={}, headers=customer.headers)
    assert accepted.status_code == 201, accepted.text
    booking_id = accepted.json()["booking"]["id"]
    proof = (await client.get(f"{API}/bookings/{booking_id}/agreement", headers=pro.headers)).json()
    agreed = json.loads(proof["agreement_json"])
    for field in ("lines", "includes", "warranty_days", "note", "service_method"):
        assert agreed[field] == WASHER[field], field

    changed = await client.post(
        f"{API}/quotes", json=quote_payload(conversation_id, **WASHER), headers=pro.headers
    )
    assert changed.json()["code"] == "ACTIVE_BOOKING_EXISTS"


async def test_lines_that_do_not_add_up_are_refused(
    client: httpx.AsyncClient, seeded: Services, email_outbox: RecordingEmailSender
) -> None:
    pro, professional_id = await _pro(client, email_outbox)
    conversation_id = await open_conversation(client, await register(client), professional_id)
    lines = WASHER["lines"]
    for bad in (
        {"lines": lines[:2]},
        {"lines": [{**line, "kind": "WORK"} for line in lines]},  # right total, wrong split
        {"lines": [{**lines[0], "amount_minor": -1}, *lines[1:]]},
        {"lines": [{**lines[0], "name": " "}, *lines[1:]]},
        {"lines": [*lines, *({"name": "Free", "amount_minor": 0, "kind": "WORK"} for _ in range(10))]},
        {"includes": ["x" * 121]},
        {"warranty_days": -1},
    ):
        response = await client.post(
            f"{API}/quotes", json=quote_payload(conversation_id, **{**WASHER, **bad}), headers=pro.headers
        )
        assert response.status_code == 422, bad


# ---------------------------------------------------------------- comparing offers


async def test_offers_are_compared_four_ways_and_stay_private(
    client: httpx.AsyncClient, seeded: Services, email_outbox: RecordingEmailSender, clock: FrozenClock
) -> None:
    customer = await register(client)
    request = await _request(client, customer, latitude="6.517400", longitude="3.391200")
    people = {  # name: (rating, reviews, total, latitude)
        "Steady": ("4.80", 150, 3_000_000, "6.600000"),
        "New": ("5.00", 1, 2_000_000, "6.520000"),
        "Cheap": ("3.00", 20, 1_000_000, None),
    }
    accounts, offers = {}, {}
    for name, (rating, reviews, total, latitude) in people.items():
        accounts[name], professional_id = await _pro(client, email_outbox, name)
        async with seeded.session_factory() as session:
            await session.execute(
                text(
                    "UPDATE professional_profiles SET rating_avg = :rating, rating_count = :reviews, "
                    "latitude = :lat, longitude = :lng WHERE id = :id"
                ),
                {
                    "rating": rating,
                    "reviews": reviews,
                    "lat": latitude,
                    "lng": "3.391200" if latitude else None,
                    "id": professional_id,
                },
            )
            await session.commit()
        offers[name] = await _offer(client, accounts[name], request, labour_minor=total, materials_minor=0)

    url = f"{API}/service-requests/{request['id']}/quotes"

    async def names(**params: Any) -> list[str]:
        response = await client.get(url, params=params, headers=customer.headers)
        assert response.status_code == 200, response.text
        return [item["professional"]["name"] for item in response.json()]

    assert await names() == await names(sort="BEST") == ["Steady", "New", "Cheap"]
    assert await names(sort="PRICE") == ["Cheap", "New", "Steady"]
    assert await names(sort="RATING") == ["New", "Steady", "Cheap"]
    assert await names(sort="NEAREST") == ["New", "Steady", "Cheap"]  # unknown distance goes last
    assert await names(sort="PRICE", limit=1, offset=1) == ["New"]
    assert (await client.get(url, params={"sort": "X"}, headers=customer.headers)).status_code == 422

    first = (await client.get(url, params={"sort": "NEAREST"}, headers=customer.headers)).json()[0]
    assert first["quote"]["id"] == offers["New"]["id"]
    assert first["professional"]["distance_km"] == 0.3
    assert {"rating", "review_count", "completed_jobs"} <= set(first["professional"])

    # Only the owner and admins: repairers never see each other's prices.
    assert (await client.get(url, headers=accounts["New"].headers)).status_code == 404
    assert (await client.get(url, headers=(await register(client)).headers)).status_code == 404
    admin = await create_admin_account(client, seeded)
    assert len((await client.get(url, headers=admin.headers)).json()) == 3

    # Turning one down leaves the request open and the others in place.
    declined = await client.post(
        f"{API}/quotes/{offers['New']['id']}/reject", json={}, headers=customer.headers
    )
    assert declined.json()["status"] == "REJECTED"
    assert await names() == ["Steady", "Cheap"]
    owner = await client.get(f"{API}/service-requests/{request['id']}", headers=customer.headers)
    assert owner.json()["status"] == "OPEN"

    # A new price replaces the old one; offers that ran out are gone.
    await _offer(client, accounts["Cheap"], request, labour_minor=3_500_000, materials_minor=0)
    assert await names(sort="PRICE") == ["Steady", "Cheap"]
    clock.advance(8 * 24 * 3600)
    customer = await relogin(client, customer)
    assert await names() == []


async def test_estimate_is_shown_and_never_a_limit(
    client: httpx.AsyncClient, seeded: Services, email_outbox: RecordingEmailSender
) -> None:
    pro, _ = await _pro(client, email_outbox)
    customer = await register(client)
    request = await _request(client, customer, estimate_minor=1_200_000)
    assert (request["estimate_minor"], request["estimate_currency"]) == (1_200_000, "NGN")
    feed = (await client.get(f"{API}/service-requests/feed", headers=pro.headers)).json()
    assert feed[0]["estimate_minor"] == 1_200_000
    assert (await _offer(client, pro, request))["total_minor"] > 1_200_000
    plain = await _request(client, customer)
    assert (plain["estimate_minor"], plain["estimate_currency"]) == (None, None)
    bad = await client.post(
        f"{API}/service-requests",
        json={
            "category_id": request["category_id"],
            "title": "A title",
            "description": "long enough text",
            "estimate_minor": 0,
        },
        headers=customer.headers,
    )
    assert bad.status_code == 422


# ---------------------------------------------------------------- pausing and asking one person


async def test_paused_request_takes_no_offers_until_resumed(
    client: httpx.AsyncClient, seeded: Services, email_outbox: RecordingEmailSender
) -> None:
    early, _ = await _pro(client, email_outbox, "Early")
    late, _ = await _pro(client, email_outbox, "Late")
    customer = await register(client)
    request = await _request(client, customer)
    offer = await _offer(client, early, request)

    assert (await _act(client, early, request, "pause")).status_code == 404
    assert (await _act(client, customer, request, "pause")).json()["status"] == "PAUSED"
    assert (await _act(client, customer, request, "pause")).status_code == 200  # again is harmless
    assert await _feed(client, late) == []
    assert (await _respond(client, late, request)).json()["code"] == "REQUEST_PAUSED"
    revised = await client.post(
        f"{API}/quotes", json=quote_payload(offer["conversation_id"]), headers=early.headers
    )
    assert revised.json()["code"] == "REQUEST_PAUSED"

    assert (await _act(client, customer, request, "resume")).json()["status"] == "OPEN"
    assert await _feed(client, late) == [request["id"]]
    assert (await _respond(client, late, request)).status_code == 201

    # An offer you already have can still be accepted while paused.
    await _act(client, customer, request, "pause")
    accepted = await client.post(f"{API}/quotes/{offer['id']}/accept", json={}, headers=customer.headers)
    assert accepted.status_code == 201, accepted.text
    assert (await _act(client, customer, request, "resume")).json()["code"] == "REQUEST_NOT_OPEN"


async def test_paused_request_can_be_cancelled_and_still_runs_out(
    client: httpx.AsyncClient, seeded: Services, clock: FrozenClock
) -> None:
    customer = await register(client)
    first, second = await _request(client, customer), await _request(client, customer)
    for request in (first, second):
        await _act(client, customer, request, "pause")
    assert (await _act(client, customer, first, "cancel")).json()["status"] == "CANCELLED"
    clock.advance(15 * 24 * 3600)
    customer = await relogin(client, customer)
    assert (await _act(client, customer, second, "resume")).json()["code"] == "REQUEST_NOT_OPEN"
    mine = (await client.get(f"{API}/service-requests/mine", headers=customer.headers)).json()
    assert {r["id"]: r["status"] for r in mine} == {first["id"]: "CANCELLED", second["id"]: "EXPIRED"}


async def test_asking_one_person_then_everyone(
    client: httpx.AsyncClient, seeded: Services, email_outbox: RecordingEmailSender
) -> None:
    # The person asked lists another trade and campus: the customer chose them, so they still see it.
    asked, asked_id = await _pro(
        client, email_outbox, "Asked", category_slug="laundry", campus_ids=[await campus_id(client, "ui")]
    )
    unilag = await campus_id(client, "unilag")
    other, _ = await _pro(client, email_outbox, "Other", campus_ids=[unilag])
    customer = await register(client)
    request = await _request(client, customer, target_professional_id=asked_id, campus_id=unilag)
    assert await _feed(client, asked) == [request["id"]]
    assert await _feed(client, other) == []
    hidden = await client.get(f"{API}/service-requests/{request['id']}", headers=other.headers)
    assert hidden.status_code == 404
    assert (await _respond(client, other, request)).status_code == 404
    assert (await _act(client, other, request, "ask-others")).status_code == 404

    opened = (await _act(client, customer, request, "ask-others")).json()
    assert (opened["targeted"], opened["target_professional_id"]) == (False, None)
    assert await _feed(client, other) == [request["id"]]
    assert (await _respond(client, other, request)).status_code == 201


# ---------------------------------------------------------------- marking a job completed


async def test_customer_marks_completed_and_pays_once(
    client: httpx.AsyncClient,
    seeded: Services,
    chain: FakeChain,
    reconciler: Reconciler,
    email_outbox: RecordingEmailSender,
) -> None:
    deal = await make_deal(client, chain, email_outbox)
    bundle = await fund(client, chain, reconciler, deal)
    assert "MARK_COMPLETED" in bundle["allowed_actions"]
    await client.post(f"{API}/bookings/{deal.booking_id}/start", headers=deal.professional.headers)
    assert "MARK_COMPLETED" in (await booking(client, deal))["allowed_actions"]
    assert "MARK_COMPLETED" not in (await booking(client, deal, deal.professional))["allowed_actions"]

    path = f"/escrows/{bundle['escrow']['id']}/release"
    prepared = (await client.post(f"{API}{path}", json={}, headers=deal.customer.headers)).json()
    signed = {"signed_xdr": sign(prepared["unsigned_xdr"], deal.customer_wallet)}
    assert (await client.post(f"{API}{path}", json=signed, headers=deal.customer.headers)).status_code == 200
    # A second tap while the first is still landing, by either route, sends nothing new.
    assert "MARK_COMPLETED" not in (await booking(client, deal))["allowed_actions"]
    again = await client.post(f"{API}{path}", json={}, headers=deal.customer.headers)
    assert again.json()["code"] == "TX_IN_FLIGHT"
    await client.post(f"{API}{path}", json=signed, headers=deal.customer.headers)
    chain.close_ledger()
    await reconciler.tick()

    done = await booking(client, deal)
    assert (done["booking"]["status"], done["escrow"]["state"]) == ("COMPLETED", "RELEASED")
    amount = int(done["escrow"]["asset_amount"])
    assert chain.balances[deal.professional_wallet.public_key] == amount
    late = await client.post(f"{API}{path}", json={}, headers=deal.customer.headers)
    assert late.json()["code"] == "RELEASE_NOT_ALLOWED"
    await client.post(f"{API}{path}", json=signed, headers=deal.customer.headers)
    chain.close_ledger()
    await reconciler.tick()
    assert chain.balances[deal.professional_wallet.public_key] == amount
    profile = (await client.get(f"{API}/professionals/{deal.professional_id}")).json()
    assert profile["completed_jobs"] == 1
    # Rating is offered straight away, and nothing waits for it.
    assert done["review"] is None
    assert "REVIEW" in done["allowed_actions"]


async def test_open_dispute_blocks_marking_completed(
    client: httpx.AsyncClient,
    seeded: Services,
    chain: FakeChain,
    reconciler: Reconciler,
    email_outbox: RecordingEmailSender,
) -> None:
    deal = await make_deal(client, chain, email_outbox)
    escrow_id = (await fund(client, chain, reconciler, deal))["escrow"]["id"]
    opened = await client.post(
        f"{API}/escrows/{escrow_id}/disputes",
        json={"reason": "NO_SHOW", "details": "Nobody came, and they stopped answering."},
        headers=deal.customer.headers,
    )
    assert opened.status_code == 201, opened.text
    assert "MARK_COMPLETED" not in (await booking(client, deal))["allowed_actions"]
    refused = await client.post(f"{API}/escrows/{escrow_id}/release", json={}, headers=deal.customer.headers)
    assert refused.json()["code"] == "DISPUTE_OPEN"


async def test_pro_can_still_submit_completion_first(
    client: httpx.AsyncClient,
    seeded: Services,
    chain: FakeChain,
    reconciler: Reconciler,
    email_outbox: RecordingEmailSender,
) -> None:
    deal = await make_deal(client, chain, email_outbox)
    await fund(client, chain, reconciler, deal)
    await chain_action(
        client, chain, reconciler, f"/bookings/{deal.booking_id}/completion", deal.professional,
        deal.professional_wallet, {"notes": "Done"},
        submit_path=f"/bookings/{deal.booking_id}/completion/submit",
    )  # fmt: skip
    actions = (await booking(client, deal))["allowed_actions"]
    assert "APPROVE_RELEASE" in actions
    assert "MARK_COMPLETED" not in actions
