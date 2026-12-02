import pandas as pd

from next82 import injury_history as ih

DATE = pd.Timestamp("2025-01-15")


def _report(day, rows):
    return pd.DataFrame([{"PLAYER_ID": p, "team": t, "status": s, "injury_type": i, "report_day": pd.Timestamp(day)}
                         for p, t, s, i in rows], columns=["PLAYER_ID", "team", "status", "injury_type", "report_day"])


REPORTS = {
    # Team A played on the 14th: player 1 Out (ACL), player 2 Questionable.
    "2025-01-14": _report("2025-01-14", [(1, "A", "Out", "ACL"), (2, "A", "Questionable", "sprain")]),
    # Team B last played on the 12th: player 3 Out (strain).
    "2025-01-12": _report("2025-01-12", [(3, "B", "Out", "strain")]),
    # A week earlier: player 1 already Out, player 2 not listed.
    "2025-01-06": _report("2025-01-06", [(1, "A", "Out", "ACL")]),
}


def reports_for(day):
    return REPORTS.get(f"{day:%Y-%m-%d}", _report(day, []))


def test_only_reports_before_the_date_and_latest_per_team():
    REPORTS["2025-01-15"] = _report("2025-01-15", [(2, "A", "Out", "sprain")])  # same day: must not be used
    try:
        f = ih.snapshot_features("2024-25", DATE, None, {"ACL"}, reports_for)
    finally:
        del REPORTS["2025-01-15"]
    assert f.loc[2, "listed_level"] == ih.STATUS_LEVEL["Questionable"]
    assert f.loc[3, "listed_out"] == 1                    # team B's latest listing, 3 days back


def test_features():
    f = ih.snapshot_features("2024-25", DATE, None, {"ACL"}, reports_for)
    assert f.loc[1, "listed_out"] == 1 and f.loc[1, "serious_injury"] == 1
    assert f.loc[1, "out_week_ago"] == 1 and f.loc[1, "days_listed"] == 7 and f.loc[1, "status_trend"] == 0
    assert f.loc[2, "status_trend"] == ih.STATUS_LEVEL["Questionable"] and f.loc[2, "days_listed"] == 0
    assert f.loc[3, "serious_injury"] == 0 and f.loc[3, "days_listed"] == 1


def test_current_features_from_the_season_log(monkeypatch):
    monkeypatch.setattr(ih, "serious_types", lambda: {"ACL"})
    log = pd.concat([*REPORTS.values(), _report("2025-01-15", [(2, "A", "Out", "sprain")])], ignore_index=True)
    f = ih.current_features(log, DATE)
    assert f.loc[1, "listed_out"] == 1 and f.loc[1, "serious_injury"] == 1
    assert f.loc[2, "listed_level"] == ih.STATUS_LEVEL["Questionable"]   # today's report isn't used yet
    assert ih.current_features(None, DATE).empty


def test_snapshots_get_features_only_from_2019_20(monkeypatch):
    monkeypatch.setattr(ih, "serious_types", lambda: {"ACL"})
    monkeypatch.setattr(ih, "snapshot_features", lambda season, date, players, serious: pd.DataFrame(
        {c: [1] for c in ih.ALL_FEATURES}, index=pd.Index([1], name="PLAYER_ID")))
    snaps = pd.DataFrame({"SEASON": ["2018-19", "2024-25", "2024-25"], "date": [DATE] * 3, "PLAYER_ID": [1, 1, 2]})
    out = ih.add_to_snapshots(snaps)
    assert out.loc[0, ih.ALL_FEATURES].isna().all()                        # no reports before 2019-20
    assert out.loc[1, "listed_out"] == 1 and out.loc[2, "listed_out"] == 0  # not listed = 0
    assert ih.add_to_snapshots(out).equals(out)                            # safe to run twice


def test_serious_types_for_the_model_stay_fixed():
    # The model was validated with these; new recovery-table rows mustn't change its features.
    assert ih.serious_types() == {"ACL", "Achilles", "labrum", "meniscus", "fracture"}


# ---------------------------------------------------------------- good news (CLEARED_FEATURES)

CLEARED_REPORTS = {
    # Team A, the day before: 1 Available (back from Out), 2 Probable, 3 Questionable,
    # 4 Available on a G League assignment; 5 (Out a week ago) is no longer listed.
    "2025-01-14": _report("2025-01-14", [(1, "A", "Available", "strain"), (2, "A", "Probable", "sprain"),
                                         (3, "A", "Questionable", "soreness"), (4, "A", "Available", "not injury"),
                                         (6, "A", "Out", "sprain")]),
    # A week earlier: 1, 5 and 6 Out with injuries; 4 Out on assignment; 7 Out for team C,
    # which hasn't had a report since (so his status now is unknown, not cleared).
    "2025-01-06": _report("2025-01-06", [(1, "A", "Out", "strain"), (5, "A", "Out", "fracture"),
                                         (6, "A", "Out", "sprain"), (4, "A", "Out", "not injury"),
                                         (7, "C", "Out", "strain")]),
}


def cleared_reports_for(day):
    return CLEARED_REPORTS.get(f"{day:%Y-%m-%d}", _report(day, []))


def test_cleared_features_separate_available_from_not_listed():
    f = ih.snapshot_features("2024-25", DATE, None, {"ACL"}, cleared_reports_for)
    assert f.loc[1, "listed_level"] == 0 and f.loc[1, "listed_cleared"] == 1   # Available: level 0, but cleared
    assert f.loc[2, "listed_cleared"] == 1 and f.loc[3, "listed_cleared"] == 0
    assert f.loc[3, "listed_questionable"] == 1 and f.loc[2, "listed_questionable"] == 0
    # A G League / two-way listing isn't news.
    assert f.loc[4, "listed_cleared"] == 0 and f.loc[4, "out_then_cleared"] == 0
    # Out a week ago, now cleared or off his team's report: back; still Out or no report since: not.
    assert f.loc[1, "out_then_cleared"] == 1 and f.loc[5, "out_then_cleared"] == 1
    assert f.loc[6, "out_then_cleared"] == 0 and f.loc[7, "out_then_cleared"] == 0


def test_cleared_features_use_only_reports_before_the_date():
    CLEARED_REPORTS["2025-01-15"] = _report("2025-01-15", [(6, "A", "Available", "sprain")])  # same day
    try:
        f = ih.snapshot_features("2024-25", DATE, None, {"ACL"}, cleared_reports_for)
    finally:
        del CLEARED_REPORTS["2025-01-15"]
    assert f.loc[6, "listed_cleared"] == 0 and f.loc[6, "out_then_cleared"] == 0


def test_original_injury_features_unchanged_by_the_new_ones():
    # injury_features.py's saved results must stay reproducible.
    assert ih.INJURY_FEATURES == ["listed_out", "listed_level", "serious_injury", "out_week_ago", "status_trend",
                                  "days_listed"]
    assert ih.ALL_FEATURES == ih.INJURY_FEATURES + ih.CLEARED_FEATURES


def test_current_listing_is_the_window_current_features_reads():
    log = pd.concat(list(CLEARED_REPORTS.values()), ignore_index=True)
    now = ih.current_listing(log, DATE).set_index("PLAYER_ID").status
    assert now[1] == "Available" and now[2] == "Probable" and 5 not in now.index   # week-ago reports aren't "now"
    assert ih.current_listing(None, DATE).empty
