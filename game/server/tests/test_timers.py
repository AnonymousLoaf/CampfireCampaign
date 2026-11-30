"""Round and combat timers, including the "no limit" choice (0 = no deadline)."""
import pytest

from app.game.state import NO_LIMIT, Ctx, clean_settings
from app.rules.character import RulesError


def ctx_with(**settings):
    c = Ctx.__new__(Ctx)  # timer logic only needs settings and phase state, not a database
    c.settings = clean_settings(settings)
    c.state = {}
    return c


def test_no_limit_is_accepted_for_round_and_combat():
    s = clean_settings({"round_timer_minutes": NO_LIMIT, "combat_timer_minutes": NO_LIMIT})
    assert s["round_timer_minutes"] == 0 and s["combat_timer_minutes"] == 0
    with pytest.raises(RulesError):
        clean_settings({"round_timer_minutes": 3})
    with pytest.raises(RulesError):
        clean_settings({"live_timer_minutes": 0})


def test_no_limit_round_opens_phases_without_a_deadline():
    c = ctx_with(round_timer_minutes=NO_LIMIT)
    assert c.timer_minutes("exploration") is None
    assert c.open_phase("exploration")["deadline"] is None
    c.reset_deadline()
    assert c.phase["deadline"] is None
    # "same as round" combat follows the round timer
    assert c.open_phase("combat")["deadline"] is None


def test_combat_timer_can_differ_from_round():
    c = ctx_with(round_timer_minutes=NO_LIMIT, combat_timer_minutes=10)
    assert c.timer_minutes("combat") == 10
    assert c.open_phase("combat")["deadline"] is not None
    c = ctx_with(round_timer_minutes=60, combat_timer_minutes=NO_LIMIT)
    assert c.timer_minutes("exploration") == 60
    assert c.timer_minutes("combat") is None


def test_live_session_still_uses_the_live_timer():
    c = ctx_with(round_timer_minutes=NO_LIMIT, live=True, live_timer_minutes=5)
    assert c.timer_minutes("exploration") == 5
    assert c.open_phase("exploration")["deadline"] is not None
